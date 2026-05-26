type CustomEventDetail = Record<string, unknown> | undefined;

function dispatch(name: string, detail?: CustomEventDetail): void {
  window.dispatchEvent(new CustomEvent(name, { detail }));
}

function waitForEvent<T>(name: string, timeout = 30000): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Wallet timeout')), timeout);

    window.addEventListener(
      name,
      (e: Event) => {
        clearTimeout(timer);
        const detail = (e as CustomEvent).detail as { error?: string } | undefined;

        if (detail?.error) {
          reject(new Error(detail.error));
        } else {
          resolve(detail as T);
        }
      },
      { once: true }
    );
  });
}

export async function getConnectedAccounts(): Promise<string[]> {
  dispatch('hodl:getaccounts');
  const res = await waitForEvent<{ accounts: string[] }>('hodl:getaccounts:result');
  return res.accounts || [];
}

export async function connectWallet(): Promise<string> {
  dispatch('hodl:connect');
  const res = await waitForEvent<{ accounts: string[] }>('hodl:connect:result');
  if (!res.accounts?.length) throw new Error('No accounts returned');
  return res.accounts[0];
}

export async function switchToBSC(): Promise<void> {
  dispatch('hodl:switchchain', { chainId: '0x38' });
  await waitForEvent('hodl:switchchain:result');
}

export async function sendTransaction(tx: {
  from: string; to: string; data: string; value: string; gas: string;
}): Promise<string> {
  dispatch('hodl:sendtx', { tx });
  const res = await waitForEvent<{ txHash: string }>('hodl:sendtx:result');
  return res.txHash;
}
