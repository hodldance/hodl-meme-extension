import { parseTweet, generateSuggestions } from '../lib/tweetParser';
import type { TweetData } from '../lib/tweetParser';
import { connectWallet, getConnectedAccounts } from './walletBridge';
import { HODL_LOGO_PATH } from '../lib/constants';
import { drawTweetCard, loadImage } from './tweetRenderer';
import { launchToken, type LaunchParams, type LaunchResult } from './launchService';
import confetti from 'canvas-confetti';

// ── Inject injected.js into page context (gives access to window.ethereum) ──
function injectScript() {
  const s = document.createElement('script');
  s.src = chrome.runtime.getURL('injected.js');
  s.onload = () => s.remove();
  (document.head || document.documentElement).appendChild(s);
}
injectScript();

// ── Modal ─────────────────────────────────────────────────────────────────────
function createModal(postEl: Element) {
  const data = parseTweet(postEl);
  const suggestions = generateSuggestions(data);

  // URL aktualnego posta/tweeta
  const postUrl = (() => {
    const a = postEl.querySelector('a[href*="/status/"]');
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
    position:fixed;inset:0;background:rgba(0,0,0,0.6);
    backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);
    display:flex;align-items:center;justify-content:center;
    z-index:999999;font-family:Inter,-apple-system,sans-serif;
  `;

  const defaultDesc = `Launched from @${data.handle}'s post — ${data.text.slice(0, 460)}`.slice(0, 500);

  // Hodl.dance style: frosted glass dialog - two column compact layout (no scroll on large screens)
  overlay.innerHTML = `
    <div id="hodl-modal" style="
      background: rgba(15, 17, 23, 0.42);
      border: 2px solid rgba(128, 128, 128, 0.18);
      border-radius: 14px;
      padding: 0;
      width: 520px; max-width: 95vw;
      color: #fff;
      box-shadow: 0 20px 60px rgba(0,0,0,0.75);
      backdrop-filter: blur(22px);
      -webkit-backdrop-filter: blur(22px);
      max-height: 92vh; overflow-y: auto; overflow-x: hidden;
      font-family: 'Space Grotesk', Inter, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
    ">
      <!-- Header -->
      <div style="display:flex;justify-content:space-between;align-items:center;padding:12px 16px 6px 16px; border-bottom: 1px solid rgba(128,128,128,0.1);">
        <div style="display:flex;align-items:center;gap:8px;">
          <img src="${chrome.runtime.getURL('assets/icon128.png')}" style="width:28px;height:28px;border-radius:5px;flex-shrink:0;" />
          <div>
            <div style="font-size:18px;font-weight:600;letter-spacing:-0.3px;">Meme It!</div>
            <div style="font-size:12px;color:#a1a1aa;">HODL.DANCE</div>
          </div>
        </div>
        <button id="hodl-close" style="background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);color:#a1a1aa;font-size:12px;cursor:pointer;width:22px;height:22px;border-radius:4px;display:flex;align-items:center;justify-content:center;">✕</button>
      </div>

      <div style="padding:10px 16px 12px;">
        <!-- Two column layout: small preview left, name + symbol right -->
        <div style="display:flex;gap:12px;margin-bottom:8px;">
          <!-- Left: smaller canvas preview -->
          <div style="flex:0 0 140px;">
            <div style="border-radius:8px;overflow:hidden;border:1px solid rgba(128,128,128,0.12);background:#111317;">
              <canvas id="hodl-canvas" width="1000" height="1000" style="width:140px;height:140px;display:block;"></canvas>
            </div>
          </div>

          <!-- Right: Token Name + Symbol (symbol always orange) -->
          <div style="flex:1; display:flex; flex-direction:column; gap:5px;">
            <div>
              <label style="font-size:14px;font-weight:500;color:#a1a1aa;text-transform:uppercase;letter-spacing:0.4px;display:block;margin-bottom:2px;">Token Name</label>
              <input id="hodl-name" value="${suggestions.name}" placeholder="e.g. Moon Cat" autocomplete="off" style="width:100%;padding:7px 10px;background:rgba(0,0,0,0.3);border:1px solid rgba(128,128,128,0.15);border-radius:6px;color:#fff;font-size:16px;box-sizing:border-box;outline:none;font-family:'Space Grotesk',Inter,-apple-system,sans-serif;"/>
            </div>
            <div>
              <label style="font-size:14px;font-weight:500;color:#a1a1aa;text-transform:uppercase;letter-spacing:0.4px;display:block;margin-bottom:2px;">Ticker</label>
              <input id="hodl-symbol" value="${suggestions.symbol}" maxlength="6" placeholder="MCAT" autocomplete="off" style="width:100%;padding:7px 10px;background:rgba(0,0,0,0.3);border:1px solid rgba(128,128,128,0.15);border-radius:6px;color:#f97316;font-size:16px;font-weight:700;box-sizing:border-box;outline:none;text-transform:uppercase;font-family:'Space Grotesk',Inter,-apple-system,sans-serif;"/>
            </div>
          </div>
        </div>

        <!-- Description compact -->
        <div style="margin-bottom:5px;">
          <label style="font-size:14px;font-weight:500;color:#a1a1aa;text-transform:uppercase;letter-spacing:0.4px;display:block;margin-bottom:2px;">Description <span style="font-weight:400;text-transform:none;">(max 500)</span></label>
          <textarea id="hodl-desc" maxlength="500" rows="2" style="width:100%;padding:7px 10px;background:rgba(0,0,0,0.3);border:1px solid rgba(128,128,128,0.15);border-radius:6px;color:#fff;font-size:15px;box-sizing:border-box;outline:none;resize:none;font-family:'Space Grotesk',Inter,-apple-system,sans-serif;line-height:1.3; min-height: 48px;">${defaultDesc}</textarea>
          <div id="hodl-desc-count" style="font-size:11px;color:#71767b;text-align:right;margin-top:0;">${defaultDesc.length}/500</div>
        </div>

        <!-- Socials compact 3 col -->
        <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:4px;margin-bottom:5px;">
          <div>
            <label style="font-size:12px;font-weight:500;color:#a1a1aa;text-transform:uppercase;letter-spacing:0.4px;display:block;margin-bottom:1px;">X</label>
            <input id="hodl-twitter" value="https://x.com/${data.handle}" style="width:100%;padding:6px 8px;background:rgba(0,0,0,0.3);border:1px solid rgba(128,128,128,0.15);border-radius:5px;color:#fff;font-size:14px;box-sizing:border-box;outline:none;font-family:'Space Grotesk',Inter,-apple-system,sans-serif;"/>
          </div>
          <div>
            <label style="font-size:12px;font-weight:500;color:#a1a1aa;text-transform:uppercase;letter-spacing:0.4px;display:block;margin-bottom:1px;">TG</label>
            <input id="hodl-telegram" placeholder="https://t.me/..." style="width:100%;padding:6px 8px;background:rgba(0,0,0,0.3);border:1px solid rgba(128,128,128,0.15);border-radius:5px;color:#fff;font-size:14px;box-sizing:border-box;outline:none;font-family:'Space Grotesk',Inter,-apple-system,sans-serif;"/>
          </div>
          <div>
            <label style="font-size:12px;font-weight:500;color:#a1a1aa;text-transform:uppercase;letter-spacing:0.4px;display:block;margin-bottom:1px;">Web</label>
            <input id="hodl-website" value="${postUrl}" placeholder="https://..." style="width:100%;padding:6px 8px;background:rgba(0,0,0,0.3);border:1px solid rgba(128,128,128,0.15);border-radius:5px;color:#fff;font-size:14px;box-sizing:border-box;outline:none;font-family:'Space Grotesk',Inter,-apple-system,sans-serif;"/>
          </div>
        </div>

        <!-- Initial Buy -->
        <div style="margin-bottom:5px;">
          <label style="font-size:12px;font-weight:500;color:#a1a1aa;text-transform:uppercase;letter-spacing:0.4px;display:block;margin-bottom:1px;">Initial Buy (BNB, optional)</label>
          <div style="position:relative;">
            <input id="hodl-buy" value="0" type="number" min="0" step="0.01" style="width:100%;padding:6px 8px 6px 26px;background:rgba(0,0,0,0.3);border:1px solid rgba(128,128,128,0.15);border-radius:5px;color:#fff;font-size:14px;box-sizing:border-box;outline:none;font-family:'Space Grotesk',Inter,-apple-system,sans-serif;"/>
            <img src="${chrome.runtime.getURL('assets/bnb.png')}" style="position:absolute;left:6px;top:50%;transform:translateY(-50%);width:14px;height:14px;object-fit:contain;" />
          </div>
        </div>

        <!-- Launch button -->
        <button id="hodl-launch" disabled style="width:100%;padding:10px;background:rgba(249,115,22,0.4);color:rgba(255,255,255,0.65);font-weight:700;font-size:14px;border:none;border-radius:7px;cursor:not-allowed;font-family:'Space Grotesk',Inter,-apple-system,sans-serif;letter-spacing:0.2px;">
          🚀 Connect wallet to launch
        </button>

        <div style="height:6px;"></div>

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
  const launchBtn     = document.getElementById('hodl-launch')       as HTMLButtonElement;

  // Dev-only test button for success modal
  const testSuccessBtn = document.getElementById('hodl-test-success') as HTMLButtonElement | null;
  testSuccessBtn?.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();

    const fakeResult: LaunchResult = {
      txHash: '0x' + '1234567890abcdef'.repeat(4),
      tokenAddress: '0x' + 'abcdef1234567890'.repeat(2) + '1234',
      tokenUrl: 'https://hodl.dance/token/0x' + 'abcdef1234567890'.repeat(2) + '1234',
      bscscanUrl: 'https://bscscan.com/tx/0x' + '1234567890abcdef'.repeat(4),
    };

    // Use current form values if user filled something
    const testName = (nameInput?.value || 'Test Meme').trim() || 'Test Meme';
    const testSymbol = (symbolInput?.value || 'TEST').trim().toUpperCase() || 'TEST';

    showLaunchSuccess(overlay, fakeResult, data, testName, testSymbol, canvas);
  });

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
    launchBtn.disabled          = false;
    launchBtn.textContent       = '🚀 Launch Token on HODL.DANCE';
    launchBtn.style.background  = 'linear-gradient(135deg,#f97316,#fb923c)';
    launchBtn.style.color       = '#fff';
    launchBtn.style.cursor      = 'pointer';
  }

  function setWalletDisconnected() {
    connectedAddress            = null;
    launchBtn.disabled          = true;
    launchBtn.textContent       = '🚀 Connect in popup to launch';
    launchBtn.style.background  = 'rgba(249,115,22,0.3)';
    launchBtn.style.color       = 'rgba(255,255,255,0.5)';
    launchBtn.style.cursor      = 'not-allowed';
  }

  // Auto-check if already connected (connect UI entirely in popup)
  getConnectedAccounts().then(accounts => {
    if (accounts && accounts[0]) setWalletConnected(accounts[0]);
  }).catch(() => {});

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

  // ── Post-launch success + share UI (Phase 0 foundation) ─────────────────────
  function showLaunchSuccess(
    overlayEl: HTMLElement,
    result: LaunchResult,
    postData: any,
    finalName: string,
    finalSymbol: string,
    previewCanvas: HTMLCanvasElement
  ) {
    const modal = overlayEl.querySelector('#hodl-modal') as HTMLElement | null;
    if (!modal) {
      overlayEl.remove();
      return;
    }

    const tokenUrl = result.tokenUrl || `https://hodl.dance/profile/${connectedAddress || ''}`;

    // Short, clean version for the composer (OG preview will handle the visual via hodl.dance link)
    const shortText = `Just launched $${finalSymbol} from @${postData.handle}'s post 🪩

${tokenUrl}

Who’s aping in? 🔥

#memecoin #HODLDANCE #BNBChain`;

    // Richer version for clipboard
    const fullText = `Just launched $${finalSymbol} (${finalName}) from @${postData.handle}'s post on HODL.DANCE 🪩

Live on the bonding curve right now:
${tokenUrl}

Created with Meme It!

#memecoin #HODLDANCE #BNBChain`;

    // Clear and style the existing #hodl-modal to match glass + prevent double
    modal.style.cssText = `
      background: rgba(15, 17, 23, 0.42);
      border: 2px solid rgba(128, 128, 128, 0.22);
      border-radius: 14px;
      color: #fff;
      box-shadow: 0 24px 70px rgba(0,0,0,0.8);
      backdrop-filter: blur(26px);
      -webkit-backdrop-filter: blur(26px);
      width: 420px; max-width: 92vw;
      font-family: 'Space Grotesk', Inter, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      overflow: hidden;
    `;
    modal.innerHTML = `
      <!-- Header with X matching main modal and hodl dialogs -->
      <div style="display:flex;justify-content:space-between;align-items:center;padding:12px 16px 8px 16px; border-bottom: 1px solid rgba(128,128,128,0.1);">
        <div style="font-size:18px;font-weight:600;">🎉 Token launched!</div>
        <button id="hodl-close-success" style="background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);color:#a1a1aa;font-size:13px;cursor:pointer;width:24px;height:24px;border-radius:5px;display:flex;align-items:center;justify-content:center;">✕</button>
      </div>

      <div style="padding:12px 16px 14px;">
        <div style="text-align:center; margin-bottom:6px;">
          <div style="font-size:15px;color:#a1a1aa;">${finalName} <span style="color:#f97316;">($${finalSymbol})</span></div>
        </div>

        <a href="${tokenUrl}" target="_blank" rel="noopener noreferrer" style="
          display:block;text-align:center;background:linear-gradient(135deg,#f97316,#fb923c);
          color:#fff;padding:10px 14px;border-radius:9px;text-decoration:none;font-weight:600;margin-bottom:5px;font-size:14px;">
          View $${finalSymbol} on HODL.DANCE →
        </a>

        <div style="display:flex;gap:8px;justify-content:center;margin-bottom:6px;flex-wrap:wrap;">
          <a href="${result.bscscanUrl}" target="_blank" rel="noopener noreferrer" style="font-size:12px;color:#f97316;text-decoration:none;">View tx on BSCScan</a>
          <a href="https://hodl.dance/profile/${connectedAddress}" target="_blank" rel="noopener noreferrer" style="font-size:12px;color:#71767b;text-decoration:none;">Your profile</a>
        </div>

        <div style="border-top:1px solid rgba(128,128,128,0.08);padding-top:8px;">
          <div style="font-size:12px;color:#e7e9ea;margin-bottom:4px;font-weight:500;text-align:center;">Ready to share on X?</div>

          <button id="hodl-publish-x" style="
            width:100%; padding:10px; 
            background:#1d9bf0; color:#fff; border:none; border-radius:8px; 
            font-size:13px; font-weight:700; cursor:pointer;
            display:flex; align-items:center; justify-content:center; gap:5px;">
            <span>🚀</span>
            <span>Publish on X</span>
          </button>

          <div style="font-size:10px;color:#555;text-align:center;margin-top:3px;line-height:1.1;">
            
          </div>
        </div>
      </div>
    `;

    // === Publish on X - prepare nice post text (OG preview from hodl.dance link) ===
    const publishBtn = modal.querySelector('#hodl-publish-x') as HTMLButtonElement | null;

    publishBtn?.addEventListener('click', async () => {
      // Copy the rich announcement text
      try {
        await navigator.clipboard.writeText(fullText);
      } catch (e) {
        console.log('Clipboard text failed');
      }

      // Open composer with short, clean, hype text (OG image from hodl.dance link will handle the visual)
      const composeUrl = `https://x.com/compose/tweet?text=${encodeURIComponent(shortText)}`;
      window.open(composeUrl, '_blank');

      // Nice feedback + instructions
      if (publishBtn) {
        publishBtn.style.background = '#22c55e';
        publishBtn.innerHTML = `<span>✓</span>`;

        const parent = publishBtn.parentElement;
        if (parent) {
          // Clear previous hints
          Array.from(parent.querySelectorAll('div')).forEach(d => d.remove());

          const steps = document.createElement('div');
          steps.style.cssText = 'font-size:9px;color:#22c55e;text-align:center;margin-top:6px;line-height:1.35;';
          steps.innerHTML = `
            Text copied to clipboard.<br>
            Composer opened.
          `;
          parent.appendChild(steps);

          setTimeout(() => {
            if (publishBtn) {
              publishBtn.style.background = '#1d9bf0';
              publishBtn.innerHTML = `<span>🚀</span><span>Publish on X</span>`;
            }
            steps.remove();
          }, 4200);
        }
      }
    });

    modal.querySelector('#hodl-close-success')?.addEventListener('click', () => overlayEl.remove());

    // Confetti effect on success (from hodl.dance template, platform colors) - above blur
    setTimeout(() => {
      confetti({
        particleCount: 250,
        spread: 100,
        origin: { y: 0.6 },
        zIndex: 1000001,
        colors: ['#f97316', '#fb923c', '#fdba74', '#facc15', '#ff6b00']
      });
    }, 50);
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

        const launchResult: LaunchResult = await launchToken(launchParams);

        // NEW: show nice success + share UI instead of blind profile redirect
        showLaunchSuccess(overlay, launchResult, data, name, symbol, canvas);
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
    display:inline-flex;align-items:center;gap:4px;
    background:linear-gradient(135deg,#f97316,#fb923c);
    color:#fff;border:none;border-radius:14px;
    padding:3px 9px;font-size:12px;font-weight:600;
    font-family:'Space Grotesk',Inter,-apple-system,sans-serif;
    cursor:pointer;margin-left:4px;vertical-align:middle;
    box-shadow:0 1px 3px rgba(249,115,22,0.25);
    transition:all 0.12s;line-height:1;
    height:24px; align-self:center; flex-shrink:0;
  `;
  btn.innerHTML = `<span style="font-size:13px;">🪩</span><span>Meme It!</span>`;
  btn.addEventListener('mouseenter', () => { btn.style.filter = 'brightness(1.1)'; btn.style.transform = 'scale(1.02)'; });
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

// ── Support for popup wallet actions (connect and status) ─────────────────────
chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === 'CONNECT_WALLET') {
    window.dispatchEvent(new CustomEvent('hodl:connect'));
    const resultHandler = (e: any) => {
      window.removeEventListener('hodl:connect:result', resultHandler);
      const detail = e.detail || {};
      if (detail.accounts && detail.accounts[0]) {
        sendResponse({ address: detail.accounts[0] });
      } else {
        sendResponse({ error: detail.error || 'Connection failed or rejected' });
      }
    };
    window.addEventListener('hodl:connect:result', resultHandler, { once: true });
    return true; // keep async channel open
  }

  if (message?.type === 'GET_WALLET_STATUS') {
    window.dispatchEvent(new CustomEvent('hodl:getaccounts'));
    const resultHandler = (e: any) => {
      window.removeEventListener('hodl:getaccounts:result', resultHandler);
      const detail = e.detail || {};
      const accounts = detail.accounts || [];
      sendResponse({ address: accounts[0] || null });
    };
    window.addEventListener('hodl:getaccounts:result', resultHandler, { once: true });
    return true;
  }
});