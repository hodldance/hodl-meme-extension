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
] as const;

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
