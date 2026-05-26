/**
 * Tweet canvas renderer
 *
 * Responsible for drawing a high-quality 1000x1000 preview card
 * that mimics a tweet for the HODL.DANCE launch modal.
 *
 * Future improvements planned:
 * - Quote tweet rendering
 * - Video thumbnail extraction (first frame)
 * - Better multi-image layout
 * - More faithful X.com typography and spacing
 */

import type { TweetData } from '../lib/tweetParser';

/**
 * Robust text wrapping for canvas.
 * Handles long unbroken strings (URLs, hashtags) better than naive word split.
 */
function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.split(/(\s+)/); // keep whitespace
  const lines: string[] = [];
  let currentLine = '';

  for (const word of words) {
    const testLine = currentLine + word;
    const width = ctx.measureText(testLine).width;

    if (width > maxWidth && currentLine.trim() !== '') {
      lines.push(currentLine.trimEnd());
      currentLine = word;

      if (lines.length >= maxLines) {
        break;
      }
    } else {
      currentLine = testLine;
    }
  }

  if (currentLine && lines.length < maxLines) {
    lines.push(currentLine.trimEnd());
  }

  // Add ellipsis if we truncated
  if (lines.length === maxLines && currentLine.length > 0) {
    let last = lines[lines.length - 1];
    while (ctx.measureText(last + '…').width > maxWidth && last.length > 0) {
      last = last.slice(0, -1);
    }
    lines[lines.length - 1] = last + '…';
  }

  return lines;
}

/**
 * Draws a rounded rectangle path.
 * Used for cards, image containers, and avatar clipping.
 */
export function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill = true
): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.arcTo(x + w, y, x + w, y + r, r);
  ctx.lineTo(x + w, y + h - r);
  ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
  ctx.lineTo(x + r, y + h);
  ctx.arcTo(x, y + h, x, y + h - r, r);
  ctx.lineTo(x, y + r);
  ctx.arcTo(x, y, x + r, y, r);
  ctx.closePath();

  if (fill) {
    ctx.fill();
  } else {
    ctx.stroke();
  }
}

export interface DrawTweetOptions {
  avatarImg: HTMLImageElement | null;
  logoImg: HTMLImageElement | null;
  tweetImgs: HTMLImageElement[];

  // Future: quote data + images, video thumbnail, etc.
}

/**
 * Renders the full tweet preview card onto the provided canvas context.
 *
 * The card now properly shows the original tweet author's display name
 * and @handle (as it appears on X), giving a much more authentic feel.
 */
export function drawTweetCard(
  ctx: CanvasRenderingContext2D,
  data: TweetData,
  opts: DrawTweetOptions
): void {
  const { avatarImg, logoImg, tweetImgs } = opts;
  const S = 1000;
  const PAD = 48;

  // Background
  ctx.fillStyle = '#16181c';
  ctx.fillRect(0, 0, S, S);
  ctx.strokeStyle = 'rgba(255,255,255,0.1)';
  ctx.lineWidth = 2;
  roundRect(ctx, 1, 1, S - 2, S - 2, 32, false);

  // Avatar
  const AVR = 52;
  const AVX = PAD + AVR;
  const AVY = PAD + AVR;

  if (avatarImg) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(AVX, AVY, AVR, 0, Math.PI * 2);
    ctx.closePath();
    ctx.clip();
    ctx.drawImage(avatarImg, AVX - AVR, AVY - AVR, AVR * 2, AVR * 2);
    ctx.restore();
  } else {
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.arc(AVX, AVY, AVR, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 42px -apple-system, sans-serif';
    ctx.textAlign = 'center';
    const fallbackLetter = (data.displayName || data.handle || '?').charAt(0).toUpperCase();
    ctx.fillText(fallbackLetter, AVX, AVY + 15);
    ctx.textAlign = 'left';
  }

  // Name and handle - show the real tweet author properly
  // (Display Name on top, @handle below it - exactly like on X.com)
  const NX = AVX + AVR + 24;
  const NY = AVY - AVR + 10;

  const displayName = (data.displayName || data.handle || 'Unknown').slice(0, 28);

  ctx.fillStyle = '#e7e9ea';
  ctx.font = 'bold 34px -apple-system, BlinkMacSystemFont, "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
  ctx.fillText(displayName, NX, NY + 32);

  // Official X-style blue checkmark for verified accounts (sized to match 34px name)
  const nameWidth = ctx.measureText(displayName).width;
  if (data.isVerified) {
    const checkX = NX + nameWidth + 12;
    const checkY = NY + 24;

    // Larger blue circle to match the visual weight of the name
    ctx.fillStyle = '#1d9bf0';
    ctx.beginPath();
    ctx.arc(checkX + 10, checkY, 11, 0, Math.PI * 2);
    ctx.fill();

    // White checkmark - bigger and better centered
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 16px -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('✓', checkX + 10, checkY + 5);
    ctx.textAlign = 'left';
  }

  ctx.fillStyle = '#71767b';
  ctx.font = '28px -apple-system, BlinkMacSystemFont, "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
  ctx.fillText(`@${data.handle}`, NX, NY + 72);

  // HODL.DANCE logo mark in top right
  ctx.fillStyle = '#e7e9ea';
  ctx.font = 'bold 44px -apple-system, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('\u{1D54F}', S - PAD, PAD + 38);
  ctx.textAlign = 'left';

  // Tweet text (word-wrapped, improved handling for long tokens)
  let textY = AVY + AVR + 44;
  ctx.fillStyle = '#e7e9ea';
  ctx.font = '32px -apple-system, BlinkMacSystemFont, "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif';

  const maxW = S - PAD * 2;
  const maxLines = tweetImgs.length > 0 ? 4 : 9;
  const lh = 48;

  const lines = wrapText(ctx, data.text || '', maxW, maxLines);
  for (const line of lines) {
    ctx.fillText(line, PAD, textY);
    textY += lh;
  }
  textY += 16;

  // Tweet images
  if (tweetImgs.length > 0) {
    const imgAreaH = Math.min(420, S - textY - 160);

    if (imgAreaH > 80) {
      if (tweetImgs.length === 1) {
        ctx.save();
        roundRect(ctx, PAD, textY, S - PAD * 2, imgAreaH, 24);
        ctx.clip();

        const img = tweetImgs[0];
        const scale = Math.max(
          (S - PAD * 2) / img.naturalWidth,
          imgAreaH / img.naturalHeight
        );
        const dw = img.naturalWidth * scale;
        const dh = img.naturalHeight * scale;

        ctx.drawImage(
          img,
          PAD + ((S - PAD * 2) - dw) / 2,
          textY + (imgAreaH - dh) / 2,
          dw,
          dh
        );
        ctx.restore();

        // Subtle border for premium feel
        ctx.strokeStyle = 'rgba(255,255,255,0.08)';
        ctx.lineWidth = 1;
        roundRect(ctx, PAD, textY, S - PAD * 2, imgAreaH, 24, false);
      } else {
        const half = (S - PAD * 2 - 8) / 2;

        tweetImgs.slice(0, 2).forEach((img, idx) => {
          const ix = PAD + idx * (half + 8);
          ctx.save();
          roundRect(ctx, ix, textY, half, imgAreaH, 20);
          ctx.clip();

          const scale = Math.max(
            half / img.naturalWidth,
            imgAreaH / img.naturalHeight
          );
          const dw = img.naturalWidth * scale;
          const dh = img.naturalHeight * scale;

          ctx.drawImage(
            img,
            ix + (half - dw) / 2,
            textY + (imgAreaH - dh) / 2,
            dw,
            dh
          );
          ctx.restore();

          // Subtle border
          ctx.strokeStyle = 'rgba(255,255,255,0.08)';
          ctx.lineWidth = 1;
          roundRect(ctx, ix, textY, half, imgAreaH, 20, false);
        });
      }

      textY += imgAreaH + 20;
    }
  }

  // Footer separator
  const footerY = S - 96;
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(PAD, footerY);
  ctx.lineTo(S - PAD, footerY);
  ctx.stroke();

  // HODL.DANCE branding in footer
  if (logoImg) {
    const logoH = 52;
    const logoW = (350 / 83) * logoH;
    ctx.drawImage(logoImg, PAD, footerY + (96 - logoH) / 2, logoW, logoH);
  } else {
    const g = ctx.createLinearGradient(PAD, 0, PAD + 300, 0);
    g.addColorStop(0, '#f97316');
    g.addColorStop(1, '#fb923c');
    ctx.fillStyle = g;
    ctx.font = 'bold 36px -apple-system, sans-serif';
    ctx.fillText('HODL.DANCE', PAD, footerY + 58);
  }

  ctx.fillStyle = '#71767b';
  ctx.font = '22px -apple-system, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('Launch, Trade, Earn and Dance with Memecoins', S - PAD, footerY + 58);
  ctx.textAlign = 'left';
}

// ── Robust Image Loading Helper ───────────────────────────────────────────────

/**
 * Loads an image with proper error handling and CORS.
 * Returns null on failure instead of throwing (prevents blocking the whole preview).
 */
export function loadImage(url: string, crossOrigin = 'anonymous'): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (!url) {
      resolve(null);
      return;
    }

    const img = new Image();
    img.crossOrigin = crossOrigin;

    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);

    // Add a safety timeout so one slow image doesn't block forever
    setTimeout(() => {
      if (!img.complete) {
        resolve(null);
      }
    }, 8000);

    img.src = url;
  });
}
