/**
 * Extension constants (English comments as per project convention)
 */

import { ethers } from 'ethers';

// ── Contract ──────────────────────────────────────────────────────────────────
export const FACTORY_ADDRESS = '0x99A1F02f56E8356e6E90A880DBb1be6EC7485737' as const;

export const FACTORY_ABI = [
  {
    inputs: [
      { name: 'name', type: 'string' },
      { name: 'symbol', type: 'string' },
    ],
    name: 'createTokenAndBondingCurve',
    outputs: [
      { name: 'token', type: 'address' },
      { name: 'bondingCurve', type: 'address' },
    ],
    stateMutability: 'payable',
    type: 'function',
  },
  // Common event shape for factory (parseLog will be used; falls back to topic scan if name differs)
  {
    anonymous: false,
    inputs: [
      { indexed: true, name: 'token', type: 'address' },
      { indexed: true, name: 'bondingCurve', type: 'address' },
      { indexed: false, name: 'name', type: 'string' },
      { indexed: false, name: 'symbol', type: 'string' },
    ],
    name: 'TokenCreated',
    type: 'event',
  },
] as const;

// Event topic for TokenCreated (from on-chain, used as robust fallback)
export const TOKEN_CREATED_TOPIC = '0x3a2480ce53a8c9229556c140c60039b8c13bce2009773b802a638deec98eae1f' as const;

export const getHodlTokenUrl = (address: string): string =>
  `https://hodl.dance/token/${address.toLowerCase()}`;

export const getBscscanTxUrl = (txHash: string): string =>
  `https://bscscan.com/tx/${txHash}`;

// 0.0001 BNB deploy fee
export const DEPLOY_FEE_WEI = ethers.parseEther('0.0001');

// ── Network ───────────────────────────────────────────────────────────────────
export const BSC_RPC_URL = 'https://bsc-dataseed.binance.org/';

export const BSC_CHAIN = {
  chainId: '0x38',
  chainName: 'BNB Smart Chain',
  nativeCurrency: { name: 'BNB', symbol: 'BNB', decimals: 18 },
  rpcUrls: [BSC_RPC_URL],
  blockExplorerUrls: ['https://bscscan.com'],
} as const;

// ── Assets ────────────────────────────────────────────────────────────────────
export const HODL_LOGO_PATH = 'assets/hodl-logo.png';

// ── Timeouts ──────────────────────────────────────────────────────────────────
export const RECEIPT_POLL_INTERVAL_MS = 2500;
export const RECEIPT_TIMEOUT_MS = 90_000;
export const WALLET_EVENT_TIMEOUT_MS = 30_000;
