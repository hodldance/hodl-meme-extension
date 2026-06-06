import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';

interface Token {
  address: string;
  name: string;
  symbol: string;
}

function Popup() {
  const [recentTokens, setRecentTokens] = useState<Token[]>([]);
  const [connectedAddress, setConnectedAddress] = useState<string | null>(null);
  const [isConnecting, setIsConnecting] = useState(false);

  const loadRecentTokens = () => {
    let url = 'https://hodl.dance/api/tokens?sort=newest&limit=5';
    if (connectedAddress) {
      url += `&creator=${connectedAddress.toLowerCase()}`;
    }
    fetch(url)
      .then(res => res.json())
      .then(data => {
        if (data?.success && data.data?.tokens) {
          setRecentTokens(data.data.tokens.slice(0, 5));
        }
      })
      .catch(() => {});
  };

  const loadWalletStatus = async () => {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (tab?.id) {
        const resp = await chrome.tabs.sendMessage(tab.id, { type: 'GET_WALLET_STATUS' });
        if (resp?.address) {
          setConnectedAddress(resp.address);
        } else {
          setConnectedAddress(null);
        }
      }
    } catch {
      setConnectedAddress(null);
    }
  };

  useEffect(() => {
    loadRecentTokens();
    loadWalletStatus();
  }, []);

  useEffect(() => {
    loadRecentTokens();
  }, [connectedAddress]);

  const handleConnect = async () => {
    setIsConnecting(true);
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (!tab?.id) {
        setIsConnecting(false);
        return;
      }
      const resp = await chrome.tabs.sendMessage(tab.id, { type: 'CONNECT_WALLET' });
      if (resp?.address) {
        setConnectedAddress(resp.address);
      } else if (resp?.error) {
        // silent, UI will reflect
      }
      setTimeout(() => {
        loadWalletStatus();
        loadRecentTokens();
      }, 800);
    } catch (e: any) {
      // silent
    }
    setIsConnecting(false);
  };

  const shortAddr = connectedAddress ? `${connectedAddress.slice(0,6)}…${connectedAddress.slice(-4)}` : null;

  return (
    <div style={{
      width: 300,
      background: 'rgba(15,17,23,0.35)',
      color: '#fff',
      fontFamily: "'Space Grotesk', Inter, system-ui, -apple-system, sans-serif",
      padding: '16px 14px 12px',
      boxSizing: 'border-box',
      border: '2px solid rgba(128,128,128,0.22)',
      borderRadius: 14,
      backdropFilter: 'blur(28px)',
      WebkitBackdropFilter: 'blur(28px)',
      boxShadow: '0 16px 50px rgba(0,0,0,0.6)',
    }}>

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
        <img
          src={chrome.runtime.getURL('assets/icon128.png')}
          style={{ width: 34, height: 34, borderRadius: 7, flexShrink: 0 }}
        />
        <div>
          <div style={{ fontSize: 18, fontWeight: 600, lineHeight: 1.05 }}>Meme It!</div>
          <div style={{ fontSize: 12, color: '#a1a1aa' }}>HODL.DANCE</div>
        </div>
      </div>

      {/* Connect Wallet - FULL connection here */}
      {shortAddr ? (
        <div style={{
          background: 'rgba(34,197,94,0.1)',
          border: '1px solid rgba(34,197,94,0.3)',
          borderRadius: 8,
          padding: '7px 10px',
          fontSize: 11,
          color: '#22c55e',
          marginBottom: 8,
          textAlign: 'center'
        }}>
          ✓ Connected: {shortAddr}
          <button
            onClick={handleConnect}
            style={{
              marginLeft: 8,
              padding: '2px 6px',
              background: 'transparent',
              color: '#22c55e',
              border: '1px solid rgba(34,197,94,0.4)',
              borderRadius: 4,
              fontSize: 9,
              cursor: 'pointer'
            }}
          >
            Reconnect
          </button>
        </div>
      ) : (
        <button
          onClick={handleConnect}
          disabled={isConnecting}
          style={{
            width: '100%',
            padding: '8px 11px',
            background: isConnecting ? 'rgba(249,115,22,0.5)' : 'linear-gradient(135deg,#f97316,#fb923c)',
            color: '#fff',
            border: 'none',
            borderRadius: 8,
            fontSize: 12,
            fontWeight: 600,
            cursor: isConnecting ? 'default' : 'pointer',
            marginBottom: 8,
          }}
        >
          {isConnecting ? 'Connecting…' : 'Connect Wallet'}
        </button>
      )}

      {/* 5 latest tokens */}
      <div style={{ marginBottom: 10 }}>
        <div style={{ fontSize: 10, color: '#a1a1aa', marginBottom: 4, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
          {connectedAddress ? 'Your latest 5' : 'Latest 5 created'}
        </div>
        {recentTokens.length > 0 ? recentTokens.map((t, idx) => (
          <a
            key={idx}
            href={`https://hodl.dance/token/${t.address}`}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              display: 'block',
              fontSize: 12,
              color: '#e7e9ea',
              textDecoration: 'none',
              padding: '3px 0',
              borderBottom: idx < recentTokens.length - 1 ? '1px solid rgba(255,255,255,0.06)' : 'none',
            }}
          >
            <span style={{ color: '#f97316', fontWeight: 600 }}>${t.symbol}</span> {t.name}
          </a>
        )) : (
          <div style={{ fontSize: 11, color: '#71767b' }}>Loading...</div>
        )}
      </div>



      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 5, marginBottom: 10 }}>
        {[
          { label: 'Network', value: 'BNB Chain' },
          { label: 'Deploy fee', value: '0.0001 BNB' },
          { label: 'Liquidity', value: 'Locked forever' },
          { label: 'Rug pull', value: 'Impossible 🔒' },
        ].map(({ label, value }) => (
          <div key={label} style={{
            background: 'rgba(255,255,255,0.025)',
            border: '1px solid rgba(128,128,128,0.1)',
            borderRadius: 6, padding: '5px 6px',
          }}>
            <div style={{ fontSize: 10, color: '#a1a1aa' }}>{label}</div>
            <div style={{ fontSize: 12, fontWeight: 600, color: '#e7e9ea' }}>{value}</div>
          </div>
        ))}
      </div>

      <a
        href="https://hodl.dance"
        target="_blank"
        style={{
          display: 'block', textAlign: 'center',
          background: 'linear-gradient(135deg,#f97316,#fb923c)',
          color: '#fff', fontSize: 13, fontWeight: 600,
          padding: '8px 11px', borderRadius: 8,
          textDecoration: 'none', letterSpacing: 0.2,
        }}
      >
        Open HODL.DANCE ↗
      </a>

      <div style={{ fontSize: 12, color: '#e7e9ea', textAlign: 'center', marginTop: 12, fontWeight: 500 }}>
        v1.2.0 · <a href="https://docs.hodl.dance/terms-of-service" target="_blank" style={{ color: '#f97316', textDecoration: 'none' }}>Terms</a>
      </div>
    </div>
  );
}

const root = createRoot(document.getElementById('root')!);
root.render(<Popup />);