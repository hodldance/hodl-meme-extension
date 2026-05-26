// Runs in PAGE context — has access to window.ethereum (MetaMask/Rabby/etc.)

// ── Pick the right provider ───────────────────────────────────────────────────
function getEthereum(): any {
  const w = window as any;

  // Multiple wallets at once (EIP-6963 / providers array)
  if (w.ethereum?.providers?.length) {
    return (
      w.ethereum.providers.find((p: any) => p.isMetaMask && !p.isRabby) ||
      w.ethereum.providers.find((p: any) => p.isRabby) ||
      w.ethereum.providers[0]
    );
  }

  // Single provider fallback chain
  return w.ethereum || w.rabby || w.coinbaseWalletExtension || null;
}

// ── BSC chain config ──────────────────────────────────────────────────────────
const BSC_CHAIN = {
  chainId: '0x38',
  chainName: 'BNB Smart Chain',
  nativeCurrency: { name: 'BNB', symbol: 'BNB', decimals: 18 },
  rpcUrls: ['https://bsc-dataseed.binance.org/'],
  blockExplorerUrls: ['https://bscscan.com'],
};

// ── Handlers ──────────────────────────────────────────────────────────────────
window.addEventListener('hodl:getaccounts', async () => {
  try {
    const eth = getEthereum();
    const accounts: string[] = eth
      ? await eth.request({ method: 'eth_accounts' })
      : [];
    window.dispatchEvent(new CustomEvent('hodl:getaccounts:result', { detail: { accounts } }));
  } catch {
    window.dispatchEvent(new CustomEvent('hodl:getaccounts:result', { detail: { accounts: [] } }));
  }
});

window.addEventListener('hodl:connect', async () => {
  try {
    const eth = getEthereum();
    if (!eth) {
      window.dispatchEvent(new CustomEvent('hodl:connect:result', { detail: { error: 'NO_WALLET' } }));
      return;
    }
    const accounts: string[] = await eth.request({ method: 'eth_requestAccounts' });
    window.dispatchEvent(new CustomEvent('hodl:connect:result', { detail: { accounts } }));
  } catch (err: any) {
    window.dispatchEvent(new CustomEvent('hodl:connect:result', { detail: { error: err.message } }));
  }
});

window.addEventListener('hodl:switchchain', async (e: any) => {
  try {
    const eth = getEthereum();
    if (!eth) {
      window.dispatchEvent(new CustomEvent('hodl:switchchain:result', { detail: { error: 'NO_WALLET' } }));
      return;
    }

    try {
      await eth.request({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId: e.detail.chainId }],
      });
    } catch (switchErr: any) {
      // 4902 = chain not added → add it automatically
      if (switchErr.code === 4902 || switchErr.code === -32603) {
        await eth.request({
          method: 'wallet_addEthereumChain',
          params: [BSC_CHAIN],
        });
      } else if (!(switchErr.message || '').toLowerCase().includes('already')) {
        throw switchErr;
      }
    }

    window.dispatchEvent(new CustomEvent('hodl:switchchain:result', { detail: { ok: true } }));
  } catch (err: any) {
    window.dispatchEvent(new CustomEvent('hodl:switchchain:result', { detail: { error: err.message } }));
  }
});

window.addEventListener('hodl:sendtx', async (e: any) => {
  try {
    const eth = getEthereum();
    if (!eth) {
      window.dispatchEvent(new CustomEvent('hodl:sendtx:result', { detail: { error: 'NO_WALLET' } }));
      return;
    }
    const txHash = await eth.request({
      method: 'eth_sendTransaction',
      params: [e.detail.tx],
    });
    window.dispatchEvent(new CustomEvent('hodl:sendtx:result', { detail: { txHash } }));
  } catch (err: any) {
    window.dispatchEvent(new CustomEvent('hodl:sendtx:result', { detail: { error: err.message } }));
  }
});