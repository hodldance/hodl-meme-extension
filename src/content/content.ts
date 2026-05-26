import { parseTweet, generateSuggestions } from '../lib/tweetParser';
import type { TweetData } from '../lib/tweetParser';
import { connectWallet, getConnectedAccounts } from './walletBridge';
import { HODL_LOGO_PATH } from '../lib/constants';
import { drawTweetCard, loadImage } from './tweetRenderer';
import { launchToken, type LaunchParams } from './launchService';

// ── Inject injected.js into page context (gives access to window.ethereum) ──
function injectScript() {
  const s = document.createElement('script');
  s.src = chrome.runtime.getURL('injected.js');
  s.onload = () => s.remove();
  (document.head || document.documentElement).appendChild(s);
}
injectScript();

// ── Modal ─────────────────────────────────────────────────────────────────────
function createModal(tweetEl: Element) {
  const data = parseTweet(tweetEl);
  const suggestions = generateSuggestions(data);

  // ✅ URL aktualnego tweeta
  const tweetUrl = (() => {
    const a = tweetEl.querySelector('a[href*="/status/"]');
    if (a) {
      const href = a.getAttribute('href') || '';
      return href.startsWith('http') ? href : `https://x.com${href}`;
    }
    return '';
  })();

  document.getElementById('hodl-modal-overlay')?.remove();

  const overlay = document.createElement('div');
  overlay.id = 'hodl-modal-overlay';
  overlay.style.cssText = `
    position:fixed;inset:0;background:rgba(0,0,0,0.75);
    backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);
    display:flex;align-items:center;justify-content:center;
    z-index:999999;font-family:Inter,-apple-system,sans-serif;
  `;

  const defaultDesc = `Launched from @${data.handle}'s tweet — ${data.text.slice(0, 460)}`.slice(0, 500);

  overlay.innerHTML = `
    <div id="hodl-modal" style="
      background:#0f1117;border:1px solid rgba(255,255,255,0.1);
      border-radius:16px;padding:0;width:480px;max-width:96vw;color:#fff;
      box-shadow:0 32px 80px rgba(0,0,0,0.85);max-height:92vh;overflow-y:auto;overflow-x:hidden;
    ">
      <div style="display:flex;justify-content:space-between;align-items:center;padding:20px 24px 0;">
        <div style="display:flex;align-items:center;gap:10px;">
          <img src="${chrome.runtime.getURL('assets/icon128.png')}" style="width:38px;height:38px;border-radius:10px;flex-shrink:0;" />
          <div>
            <div style="font-size:16px;font-weight:700;">Meme It! <small>beta</small></div>
            <div style="font-size:11px;color:#71767b;">Launch as memecoin on HODL.DANCE</div>
          </div>
        </div>
        <button id="hodl-close" style="background:rgba(255,255,255,0.08);border:1px solid rgba(255,255,255,0.1);color:#71767b;font-size:14px;cursor:pointer;width:30px;height:30px;border-radius:8px;display:flex;align-items:center;justify-content:center;">✕</button>
      </div>

      <div style="height:1px;background:rgba(255,255,255,0.08);margin:16px 0 0;"></div>

      <div style="padding:16px 24px 24px;display:flex;flex-direction:column;gap:14px;">

        <div style="border-radius:12px;overflow:hidden;border:1px solid rgba(255,255,255,0.08);">
          <canvas id="hodl-canvas" width="1000" height="1000" style="width:100%;display:block;"></canvas>
        </div>

        <div id="hodl-wallet-bar" style="display:flex;align-items:center;justify-content:space-between;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);border-radius:10px;padding:10px 14px;">
          <div style="display:flex;align-items:center;gap:8px;">
            <span id="hodl-wallet-dot" style="width:8px;height:8px;border-radius:50%;background:#71767b;flex-shrink:0;"></span>
            <span id="hodl-wallet-label" style="font-size:13px;color:#71767b;">Wallet not connected</span>
          </div>
          <button id="hodl-connect-btn" style="background:linear-gradient(135deg,#f97316,#fb923c);color:#fff;border:none;border-radius:8px;padding:6px 14px;font-size:12px;font-weight:600;cursor:pointer;font-family:Inter,-apple-system,sans-serif;">Connect Wallet</button>
        </div>

        <div style="display:grid;grid-template-columns:1fr 110px;gap:10px;">
          <div>
            <label style="font-size:11px;font-weight:600;color:#71767b;text-transform:uppercase;letter-spacing:0.5px;display:block;margin-bottom:6px;">Token Name</label>
            <input id="hodl-name" value="${suggestions.name}" placeholder="e.g. Moon Cat" autocomplete="off" style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.12);border-radius:10px;color:#fff;font-size:14px;box-sizing:border-box;outline:none;font-family:Inter,-apple-system,sans-serif;"/>
          </div>
          <div>
            <label style="font-size:11px;font-weight:600;color:#71767b;text-transform:uppercase;letter-spacing:0.5px;display:block;margin-bottom:6px;">Ticker</label>
            <input id="hodl-symbol" value="${suggestions.symbol}" maxlength="6" placeholder="MCAT" autocomplete="off" style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.12);border-radius:10px;color:#f97316;font-size:14px;font-weight:700;box-sizing:border-box;outline:none;text-transform:uppercase;font-family:Inter,-apple-system,sans-serif;"/>
          </div>
        </div>

        <div>
          <label style="font-size:11px;font-weight:600;color:#71767b;text-transform:uppercase;letter-spacing:0.5px;display:block;margin-bottom:6px;">Description <span style="font-weight:400;text-transform:none;">(max 500)</span></label>
          <textarea id="hodl-desc" maxlength="500" rows="2" style="width:100%;padding:9px 12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.12);border-radius:10px;color:#fff;font-size:13px;box-sizing:border-box;outline:none;resize:none;font-family:Inter,-apple-system,sans-serif;line-height:1.5;">${defaultDesc}</textarea>
          <div id="hodl-desc-count" style="font-size:10px;color:#71767b;text-align:right;margin-top:2px;">${defaultDesc.length}/500</div>
        </div>

        <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;">
          <div>
            <label style="font-size:11px;font-weight:600;color:#71767b;text-transform:uppercase;letter-spacing:0.5px;display:block;margin-bottom:6px;">Twitter/X</label>
            <input id="hodl-twitter" value="https://x.com/${data.handle}" style="width:100%;padding:8px 10px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.12);border-radius:10px;color:#fff;font-size:12px;box-sizing:border-box;outline:none;font-family:Inter,-apple-system,sans-serif;"/>
          </div>
          <div>
            <label style="font-size:11px;font-weight:600;color:#71767b;text-transform:uppercase;letter-spacing:0.5px;display:block;margin-bottom:6px;">Telegram</label>
            <input id="hodl-telegram" placeholder="https://t.me/..." style="width:100%;padding:8px 10px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.12);border-radius:10px;color:#fff;font-size:12px;box-sizing:border-box;outline:none;font-family:Inter,-apple-system,sans-serif;"/>
          </div>
          <div>
            <label style="font-size:11px;font-weight:600;color:#71767b;text-transform:uppercase;letter-spacing:0.5px;display:block;margin-bottom:6px;">Website</label>
            <!-- Tweet URL as default website value -->
            <input id="hodl-website" value="${tweetUrl}" placeholder="https://..." style="width:100%;padding:8px 10px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.12);border-radius:10px;color:#fff;font-size:12px;box-sizing:border-box;outline:none;font-family:Inter,-apple-system,sans-serif;"/>
          </div>
        </div>

        <div>
          <label style="font-size:11px;font-weight:600;color:#71767b;text-transform:uppercase;letter-spacing:0.5px;display:block;margin-bottom:6px;">Initial Buy <span style="font-weight:400;text-transform:none;color:#555;">(BNB, optional)</span></label>
          <div style="position:relative;">
            <input id="hodl-buy" value="0" type="number" min="0" step="0.01" style="width:100%;padding:9px 12px 9px 36px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.12);border-radius:10px;color:#fff;font-size:13px;box-sizing:border-box;outline:none;font-family:Inter,-apple-system,sans-serif;"/>
            <span style="position:absolute;left:12px;top:50%;transform:translateY(-50%);color:#f59e0b;font-size:13px;font-weight:700;">⬡</span>
          </div>
        </div>

        <div style="display:flex;align-items:flex-start;gap:10px;background:rgba(249,115,22,0.06);border:1px solid rgba(249,115,22,0.15);border-radius:10px;padding:10px 14px;">
          <span style="font-size:15px;flex-shrink:0;margin-top:1px;">🔒</span>
          <div style="font-size:12px;color:#71767b;line-height:1.6;">
            <span style="color:#f97316;font-weight:600;">0.0001 BNB</span> deploy fee · Liquidity locked forever · No rug possible
          </div>
        </div>

        <button id="hodl-launch" disabled style="width:100%;padding:13px;background:rgba(249,115,22,0.3);color:rgba(255,255,255,0.5);font-weight:700;font-size:15px;border:none;border-radius:10px;cursor:not-allowed;font-family:Inter,-apple-system,sans-serif;transition:all 0.2s;letter-spacing:0.2px;">
          🚀 Connect wallet to launch
        </button>

        <p style="font-size:11px;color:#555;text-align:center;margin:0;">
          By launching you agree to <a href="https://docs.hodl.dance/terms-of-service" target="_blank" style="color:#f97316;text-decoration:none;">Terms of Service</a>
        </p>
      </div>
    </div>
  `;

  document.body.appendChild(overlay);

  const nameInput     = document.getElementById('hodl-name')         as HTMLInputElement;
  const symbolInput   = document.getElementById('hodl-symbol')       as HTMLInputElement;
  const descTA        = document.getElementById('hodl-desc')         as HTMLTextAreaElement;
  const descCount     = document.getElementById('hodl-desc-count')   as HTMLDivElement;
  const buyInput      = document.getElementById('hodl-buy')          as HTMLInputElement;
  const twitterInput  = document.getElementById('hodl-twitter')      as HTMLInputElement;
  const telegramInput = document.getElementById('hodl-telegram')     as HTMLInputElement;
  const websiteInput  = document.getElementById('hodl-website')      as HTMLInputElement;
  const canvas        = document.getElementById('hodl-canvas')       as HTMLCanvasElement;
  const ctx           = canvas.getContext('2d')!;
  const connectBtn    = document.getElementById('hodl-connect-btn')  as HTMLButtonElement;
  const launchBtn     = document.getElementById('hodl-launch')       as HTMLButtonElement;
  const walletDot     = document.getElementById('hodl-wallet-dot')   as HTMLSpanElement;
  const walletLabel   = document.getElementById('hodl-wallet-label') as HTMLSpanElement;

  [nameInput, symbolInput, buyInput, twitterInput, telegramInput, websiteInput].forEach(inp => {
    inp.addEventListener('focus', () => inp.style.borderColor = 'rgba(249,115,22,0.6)');
    inp.addEventListener('blur',  () => inp.style.borderColor = 'rgba(255,255,255,0.12)');
  });
  descTA.addEventListener('focus', () => descTA.style.borderColor = 'rgba(249,115,22,0.6)');
  descTA.addEventListener('blur',  () => descTA.style.borderColor = 'rgba(255,255,255,0.12)');
  descTA.addEventListener('input', () => { descCount.textContent = `${descTA.value.length}/500`; });

  // ── Wallet ─────────────────────────────────────────────────────────────────
  let connectedAddress: string | null = null;

  function setWalletConnected(address: string) {
    connectedAddress = address;
    walletDot.style.background  = '#22c55e';
    walletLabel.style.color     = '#22c55e';
    walletLabel.textContent     = `${address.slice(0, 6)}…${address.slice(-4)}`;
    connectBtn.textContent      = 'Disconnect';
    connectBtn.style.background = 'rgba(255,255,255,0.08)';
    connectBtn.style.color      = '#71767b';
    launchBtn.disabled          = false;
    launchBtn.textContent       = '🚀 Launch Token on HODL.DANCE';
    launchBtn.style.background  = 'linear-gradient(135deg,#f97316,#fb923c)';
    launchBtn.style.color       = '#fff';
    launchBtn.style.cursor      = 'pointer';
  }

  function setWalletDisconnected() {
    connectedAddress            = null;
    walletDot.style.background  = '#71767b';
    walletLabel.style.color     = '#71767b';
    walletLabel.textContent     = 'Wallet not connected';
    connectBtn.textContent      = 'Connect Wallet';
    connectBtn.style.background = 'linear-gradient(135deg,#f97316,#fb923c)';
    connectBtn.style.color      = '#fff';
    launchBtn.disabled          = true;
    launchBtn.textContent       = '🚀 Connect wallet to launch';
    launchBtn.style.background  = 'rgba(249,115,22,0.3)';
    launchBtn.style.color       = 'rgba(255,255,255,0.5)';
    launchBtn.style.cursor      = 'not-allowed';
  }

  // Auto-check if already connected
  getConnectedAccounts().then(accounts => {
    if (accounts && accounts[0]) setWalletConnected(accounts[0]);
  }).catch(() => {});

  connectBtn.addEventListener('click', async () => {
    if (connectedAddress) { setWalletDisconnected(); return; }
    try {
      connectBtn.textContent   = 'Connecting…';
      connectBtn.style.opacity = '0.7';
      const address = await connectWallet();
      setWalletConnected(address);
    } catch (err: any) {
      connectBtn.textContent   = 'Connect Wallet';
      connectBtn.style.opacity = '1';
      const msg = (err.message || '').toLowerCase();
      if (msg.includes('no_wallet') || msg.includes('no wallet')) {
        alert('No wallet found. Please install MetaMask or Rabby.');
      } else if (!msg.includes('reject') && !msg.includes('denied') && !msg.includes('cancel')) {
        alert(`Connection failed: ${err.message}`);
      }
    } finally {
      connectBtn.style.opacity = '1';
    }
  });

  // ── Canvas drawing (improved foundation) ───────────────────────────────────
  let avatarImg: HTMLImageElement | null = null;
  let logoImg: HTMLImageElement | null = null;
  const tweetImgs: HTMLImageElement[] = [];

  function redraw() {
    ctx.clearRect(0, 0, 1000, 1000);
    drawTweetCard(ctx, data, {
      avatarImg,
      logoImg,
      tweetImgs,
    });
  }

  // Use robust loader so one failed image doesn't break the entire preview
  const logoUrl = chrome.runtime.getURL(HODL_LOGO_PATH);

  // Priority: video thumbnail / GIF first frame > regular images
  const mediaToLoad: string[] = [];
  if (data.videoThumbnailUrl) mediaToLoad.push(data.videoThumbnailUrl);
  mediaToLoad.push(...data.imageUrls.slice(0, 2));

  Promise.all([
    loadImage(logoUrl),
    data.avatarUrl ? loadImage(data.avatarUrl) : Promise.resolve(null),
    ...mediaToLoad.map((url) => loadImage(url)),
  ]).then(([logo, avatar, ...media]) => {
    logoImg = logo;
    avatarImg = avatar;
    tweetImgs.push(...(media.filter(Boolean) as HTMLImageElement[]));
    redraw();
  });

  // Live preview updates when editing token name or ticker (affects badge + future elements)
  nameInput.addEventListener('input', redraw);
  symbolInput.addEventListener('input', redraw);

  nameInput.addEventListener('input',   redraw);
  symbolInput.addEventListener('input', redraw);

  document.getElementById('hodl-close')!.addEventListener('click', () => overlay.remove());
  overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.remove(); });

  launchBtn.addEventListener('mouseenter', () => {
    if (!launchBtn.disabled) { launchBtn.style.filter = 'brightness(1.1)'; launchBtn.style.transform = 'translateY(-1px)'; }
  });
  launchBtn.addEventListener('mouseleave', () => { launchBtn.style.filter = ''; launchBtn.style.transform = ''; });

  // ── Launch ─────────────────────────────────────────────────────────────────
  function setLaunchStatus(text: string) {
    if (!document.getElementById('hodl-spin-style')) {
      const s = document.createElement('style');
      s.id = 'hodl-spin-style';
      s.textContent = '@keyframes hodl-spin{to{transform:rotate(360deg)}}';
      document.head.appendChild(s);
    }
    launchBtn.innerHTML = `<span style="display:inline-flex;align-items:center;gap:8px;"><span style="width:14px;height:14px;border:2px solid rgba(255,255,255,0.3);border-top-color:#fff;border-radius:50%;display:inline-block;animation:hodl-spin 0.8s linear infinite;"></span>${text}</span>`;
    launchBtn.style.background = 'rgba(249,115,22,0.5)';
    launchBtn.disabled = true;
  }

  function resetLaunchBtn() {
    launchBtn.textContent      = '🚀 Launch Token on HODL.DANCE';
    launchBtn.style.background = 'linear-gradient(135deg,#f97316,#fb923c)';
    launchBtn.style.color      = '#fff';
    launchBtn.disabled         = false;
  }

  launchBtn.addEventListener('click', async () => {
    if (launchBtn.disabled || !connectedAddress) return;

    const name = nameInput.value.trim();
    const symbol = symbolInput.value.trim().toUpperCase();
    const desc = descTA.value.trim();
    const twitter = twitterInput.value.trim();
    const telegram = telegramInput.value.trim();
    const website = websiteInput.value.trim();
    const initialBuy = parseFloat(buyInput.value) || 0;

    if (!name) {
      nameInput.style.borderColor = '#ef4444';
      nameInput.focus();
      return;
    }
    if (!symbol) {
      symbolInput.style.borderColor = '#ef4444';
      symbolInput.focus();
      return;
    }

    canvas.toBlob(async (blob) => {
      if (!blob) return;

      try {
        setLaunchStatus('⬆️ Uploading logo…');

        const launchParams: LaunchParams = {
          name,
          symbol,
          description: desc,
          twitter,
          telegram,
          website,
          creator: connectedAddress,
          initialBuy,
          previewBlob: blob,
        };

        setLaunchStatus('🚀 Launching on HODL.DANCE…');

        await launchToken(launchParams);

        overlay.remove();

        // Redirect to user's profile on HODL.DANCE after successful launch
        window.open(`https://hodl.dance/profile/${connectedAddress}`, '_blank');
      } catch (err: any) {
        const msg = (err.message || '').toLowerCase();
        if (!msg.includes('rejected') && !msg.includes('denied') && !msg.includes('cancel')) {
          alert(`❌ ${(err.message || 'Unknown error').slice(0, 200)}`);
        }
        resetLaunchBtn();
      }
    }, 'image/png');
  });
}

// ── Button inject ─────────────────────────────────────────────────────────────
function injectButton(tweetEl: Element) {
  if (tweetEl.querySelector('.hodl-meme-btn')) return;
  const actionsBar =
    tweetEl.querySelector('[role="group"]') ||
    tweetEl.querySelector('[data-testid="tweet-action-bar"]');
  if (!actionsBar) return;

  const btn = document.createElement('button');
  btn.className = 'hodl-meme-btn';
  btn.title = 'Launch as memecoin on HODL.DANCE';
  btn.style.cssText = `
    display:inline-flex;align-items:center;gap:5px;
    background:linear-gradient(135deg,#f97316,#fb923c);
    color:#fff;border:none;border-radius:20px;
    padding:5px 12px;font-size:12px;font-weight:600;
    font-family:Inter,-apple-system,sans-serif;
    cursor:pointer;margin-left:6px;vertical-align:middle;
    box-shadow:0 2px 8px rgba(249,115,22,0.3);
    transition:all 0.15s;line-height:1;
  `;
  btn.innerHTML = `<span style="font-size:13px;">🪩</span><span>Meme It!</span>`;
  btn.addEventListener('mouseenter', () => { btn.style.filter = 'brightness(1.1)'; btn.style.transform = 'scale(1.04)'; });
  btn.addEventListener('mouseleave', () => { btn.style.filter = ''; btn.style.transform = ''; });
  btn.addEventListener('click', (e) => { e.stopPropagation(); e.preventDefault(); createModal(tweetEl); });
  actionsBar.appendChild(btn);
}

// ── Observer ──────────────────────────────────────────────────────────────────
const observer = new MutationObserver(() => {
  document.querySelectorAll('[data-testid="tweet"]').forEach(injectButton);
});
observer.observe(document.body, { childList: true, subtree: true });
document.querySelectorAll('[data-testid="tweet"]').forEach(injectButton);