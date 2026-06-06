/**
 * Launch Service
 *
 * Handles the end-to-end flow of launching a memecoin:
 * - Uploading the generated preview image as logo (via background worker)
 * - Switching to BSC
 * - Building and sending the createTokenAndBondingCurve transaction
 * - Waiting for receipt and extracting the deployed token address (best effort)
 */

import { ethers } from 'ethers';
import {
  FACTORY_ADDRESS,
  FACTORY_ABI,
  DEPLOY_FEE_WEI,
  BSC_RPC_URL,
  TOKEN_CREATED_TOPIC,
  getHodlTokenUrl,
  getBscscanTxUrl,
} from '../lib/constants';
import { sendTransaction, switchToBSC } from './walletBridge';

// ── Types ─────────────────────────────────────────────────────────────────────

export interface LaunchParams {
  name: string;
  symbol: string;
  description: string;
  twitter: string;
  telegram: string;
  website: string;
  creator: string; // wallet address
  initialBuy: number; // in BNB (human readable)
  previewBlob: Blob;
}

export interface LaunchResult {
  txHash: string;
  tokenAddress: string | null;
  tokenUrl: string | null;      // direct https://hodl.dance/token/0x...
  bscscanUrl: string;           // always available
}

// ── Internal helpers ──────────────────────────────────────────────────────────

async function uploadLogoAndGetUrl(params: LaunchParams): Promise<string> {
  const { previewBlob, symbol, name, description, twitter, telegram, website, creator } = params;

  const base64 = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(previewBlob);
  });

  return new Promise((resolve, reject) => {
    chrome.runtime.sendMessage(
      {
        type: 'UPLOAD_LOGO',
        base64,
        symbol,
        name,
        description,
        twitter,
        telegram,
        website,
        creator,
      },
      (res) => {
        if (chrome.runtime.lastError) {
          return reject(new Error(chrome.runtime.lastError.message));
        }
        if (!res?.ok) {
          return reject(new Error(res?.error || 'Upload failed'));
        }
        resolve(res.logoUrl);
      }
    );
  });
}

async function waitForReceipt(
  txHash: string,
  maxWait = 90_000
): Promise<Record<string, unknown>> {
  const start = Date.now();

  while (Date.now() - start < maxWait) {
    try {
      const res = await fetch(BSC_RPC_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: 1,
          method: 'eth_getTransactionReceipt',
          params: [txHash],
        }),
      });

      const json = await res.json();
      if (json.result) {
        return json.result;
      }
    } catch {
      // ignore transient RPC errors
    }

    await new Promise((r) => setTimeout(r, 2500));
  }

  throw new Error('Transaction timeout — check BSCScan');
}

function extractTokenAddressFromReceipt(
  receipt: Record<string, unknown>,
  iface?: ethers.Interface
): string | null {
  const logs = (receipt as any)?.logs;
  if (!Array.isArray(logs)) return null;

  // 1. Preferred: proper event parse using Interface
  if (iface) {
    for (const log of logs) {
      try {
        const parsed = iface.parseLog({ topics: log.topics || [], data: log.data || '0x' });
        if (parsed?.args?.token) {
          const addr = parsed.args.token as string;
          if (addr && addr.startsWith('0x')) return addr;
        }
      } catch {
        // not this log or unknown event
      }
    }
  }

  // 2. Known topic (from on-chain emission)
  for (const log of logs) {
    try {
      const topics = log.topics || [];
      if (topics[0] === TOKEN_CREATED_TOPIC && topics[1]?.length === 66) {
        return '0x' + topics[1].slice(26);
      }
    } catch {}
  }

  // 3. Legacy naive fallback (indexed address in topics[1])
  for (const log of logs) {
    try {
      if (log.topics?.[1] && log.topics[1].length === 66) {
        const candidate = '0x' + log.topics[1].slice(26);
        if (candidate.length === 42) return candidate;
      }
    } catch {}
  }

  return null;
}

/**
 * Best-effort fallback: query recent tokens from HODL API and match by creator + name/symbol.
 * This is very reliable because the logo+metadata upload happens moments before the on-chain tx.
 */
async function resolveTokenAddressFromApi(
  creator: string,
  name: string,
  symbol: string
): Promise<string | null> {
  try {
    const res = await fetch('https://hodl.dance/api/tokens?sort=newest&limit=10');
    if (!res.ok) return null;

    const json = await res.json();
    const tokens: any[] = json?.data?.tokens || [];

    const c = creator.toLowerCase();
    const n = name.toLowerCase().trim();
    const s = symbol.toLowerCase().trim();
    const cutoff = Date.now() - 1000 * 60 * 15; // last 15 minutes

    for (const t of tokens) {
      const tCreator = (t.creator || '').toLowerCase();
      const tName = (t.name || '').toLowerCase();
      const tSymbol = (t.symbol || '').toLowerCase();
      const createdMs = t.created_at ? new Date(t.created_at).getTime() : 0;

      const creatorMatch = tCreator === c;
      const nameOrSymbolMatch = tName === n || tSymbol === s;

      if (creatorMatch && nameOrSymbolMatch) {
        // Prefer very recent ones
        if (createdMs === 0 || createdMs > cutoff) {
          return t.address || null;
        }
        // Still return it if it's the best match
        return t.address || null;
      }
    }
  } catch {
    // network / parse error — silent fallback
  }
  return null;
}

// ── Public API ───────────────────────────────────────────────────────────────

/**
 * Executes the full launch flow:
 * 1. Uploads the canvas preview as logo
 * 2. Switches wallet to BSC
 * 3. Sends the createTokenAndBondingCurve transaction (+ optional initial buy)
 * 4. Waits for confirmation
 * 5. Extracts token address (on-chain logs preferred, API fallback)
 * 6. Returns direct links (token page + bscscan)
 */
export async function launchToken(params: LaunchParams): Promise<LaunchResult> {
  // 1. Upload logo via background
  const logoUrl = await uploadLogoAndGetUrl(params);
  // Note: logoUrl is not currently used after upload, but the backend needs it.

  // 2. Ensure we are on BSC
  await switchToBSC();

  // 3. Build transaction
  const iface = new ethers.Interface(FACTORY_ABI);
  const initialBuyWei =
    params.initialBuy > 0 ? ethers.parseEther(String(params.initialBuy)) : 0n;

  const calldata = iface.encodeFunctionData('createTokenAndBondingCurve', [
    params.name,
    params.symbol,
  ]);
  const totalValue = DEPLOY_FEE_WEI + initialBuyWei;

  // 4. Send transaction (wallet will prompt)
  const txHash = await sendTransaction({
    from: params.creator,
    to: FACTORY_ADDRESS,
    data: calldata,
    value: '0x' + totalValue.toString(16),
    gas: '0x124F80',
  });

  // 5. Wait for receipt
  const receipt = await waitForReceipt(txHash);

  // 6. Robust token address extraction (on-chain first, then API)
  let tokenAddress = extractTokenAddressFromReceipt(receipt, iface);
  if (!tokenAddress) {
    tokenAddress = await resolveTokenAddressFromApi(params.creator, params.name, params.symbol);
  }

  const tokenUrl = tokenAddress ? getHodlTokenUrl(tokenAddress) : null;
  const bscscanUrl = getBscscanTxUrl(txHash);

  return { txHash, tokenAddress, tokenUrl, bscscanUrl };
}
