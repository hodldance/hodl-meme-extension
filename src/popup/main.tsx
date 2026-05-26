import React from 'react';
import { createRoot } from 'react-dom/client';

function Popup() {
  return (
    <div style={{
      width: 280,
      background: '#0f1117',
      color: '#fff',
      fontFamily: 'Inter,-apple-system,sans-serif',
      padding: '24px 20px 20px',
      boxSizing: 'border-box',
    }}>

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
        <img
          src={chrome.runtime.getURL('assets/icon128.png')}
          style={{ width: 44, height: 44, borderRadius: 12, flexShrink: 0 }}
        />
        <div>
          <div style={{ fontSize: 15, fontWeight: 700, lineHeight: 1.2 }}>HODL.DANCE</div>
          <div style={{ fontSize: 11, color: '#71767b', marginTop: 2 }}>Meme It! <small>beta</small></div>
        </div>
      </div>

      {/* Divider */}
      <div style={{ height: 1, background: 'rgba(255,255,255,0.07)', marginBottom: 16 }} />

      {/* Instruction */}
      <div style={{
        background: 'rgba(249,115,22,0.06)',
        border: '1px solid rgba(249,115,22,0.15)',
        borderRadius: 12,
        padding: '12px 14px',
        fontSize: 12,
        color: '#9ca3af',
        lineHeight: 1.7,
        marginBottom: 16,
      }}>
        Go to <strong style={{ color: '#e7e9ea' }}>x.com</strong> and click the button<br />
        <span style={{
          display: 'inline-flex', alignItems: 'center', gap: 4,
          background: 'linear-gradient(135deg,#f97316,#fb923c)',
          padding: '2px 10px', borderRadius: 20, color: '#fff',
          fontSize: 11, fontWeight: 600, margin: '4px 0',
        }}>🪩 Meme It!</span><br />
        on any tweet to launch a memecoin.
      </div>

      {/* Stats row */}
      <div style={{
        display: 'grid', gridTemplateColumns: '1fr 1fr',
        gap: 8, marginBottom: 16,
      }}>
        {[
          { label: 'Network',    value: 'BNB Chain' },
          { label: 'Deploy fee', value: '0.0001 BNB' },
          { label: 'Liquidity',  value: 'Locked forever' },
          { label: 'Rug pull',   value: 'Impossible 🔒' },
        ].map(({ label, value }) => (
          <div key={label} style={{
            background: 'rgba(255,255,255,0.04)',
            border: '1px solid rgba(255,255,255,0.07)',
            borderRadius: 10, padding: '8px 10px',
          }}>
            <div style={{ fontSize: 10, color: '#71767b', marginBottom: 2 }}>{label}</div>
            <div style={{ fontSize: 12, fontWeight: 600, color: '#e7e9ea' }}>{value}</div>
          </div>
        ))}
      </div>

      {/* CTA */}
      <a
        href="https://hodl.dance"
        target="_blank"
        style={{
          display: 'block', textAlign: 'center',
          background: 'linear-gradient(135deg,#f97316,#fb923c)',
          color: '#fff', fontSize: 13, fontWeight: 600,
          padding: '10px', borderRadius: 10,
          textDecoration: 'none', letterSpacing: 0.2,
        }}
      >
        Open HODL.DANCE ↗
      </a>

      {/* Footer */}
      <div style={{ fontSize: 10, color: '#374151', textAlign: 'center', marginTop: 12 }}>
        v1.1.0 · <a href="https://docs.hodl.dance/terms-of-service" target="_blank" style={{ color: '#374151', textDecoration: 'none' }}>Terms</a>
      </div>
    </div>
  );
}

const root = createRoot(document.getElementById('root')!);
root.render(<Popup />);