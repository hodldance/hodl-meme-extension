export interface TweetData {
  handle: string;
  displayName: string;
  text: string;
  avatarUrl: string;
  imageUrls: string[];
  tweetUrl: string;

  // Future extensions for high-quality rendering (populated later)
  timestamp?: string;           // e.g. "2h" or ISO
  likeCount?: number;
  retweetCount?: number;
  replyCount?: number;

  // Quote tweet support
  quoteTweet?: {
    handle: string;
    displayName: string;
    text: string;
    avatarUrl?: string;
    imageUrls?: string[];
  };

  // Video / GIF support
  videoThumbnailUrl?: string;   // poster or first frame if available
  hasVideo?: boolean;
  isGif?: boolean;              // treat GIFs specially (looping feel)

  // Verified account (blue checkmark on X)
  isVerified?: boolean;
}

export function parseTweet(el: Element): TweetData {
  // handle
  const handleEl = el.querySelector('[data-testid="User-Name"] a[href*="/"]');
  const href = handleEl?.getAttribute('href') || '';
  const handle = href.replace('/', '').split('/')[0] || 'unknown';

  // display name
  const nameEl = el.querySelector('[data-testid="User-Name"] span span');
  const displayName = nameEl?.textContent?.trim() || handle;

  // tweet text
  const textEl = el.querySelector('[data-testid="tweetText"]');
  const text = textEl?.textContent?.trim() || '';

  // avatar
  const avatarEl = el.querySelector('[data-testid^="UserAvatar"] img') as HTMLImageElement | null;
  let avatarUrl = avatarEl?.src || '';
  if (avatarUrl) {
    avatarUrl = avatarUrl.replace(/_normal\.|_bigger\./, '_400x400.');
  }

  // Verified status (blue checkmark)
  const userNameContainer = el.querySelector('[data-testid="User-Name"]');
  const verifiedEl = userNameContainer?.querySelector('[data-testid="icon-verified"], [aria-label*="Verified account"]');
  const isVerified = !!verifiedEl;

  // tweet images (photos, GIFs, link previews)
  const imageUrls: string[] = [];

  // Standard tweet photos + GIFs
  el.querySelectorAll(
    '[data-testid="tweetPhoto"] img, [data-testid="tweet-image-container"] img, [data-testid="media-image"] img'
  ).forEach((img) => {
    const src = (img as HTMLImageElement).src;
    if (src && !src.includes('/profile_images/') && !imageUrls.includes(src)) {
      imageUrls.push(src);
    }
  });

  // Link preview / card images (very common for links)
  el.querySelectorAll(
    '[data-testid="card.wrapper"] img, [data-testid="cardImage"] img, [data-testid="card.media"] img'
  ).forEach((img) => {
    const src = (img as HTMLImageElement).src;
    if (src && !imageUrls.includes(src)) {
      imageUrls.push(src);
    }
  });

  // Video / GIF detection
  let hasVideo = false;
  let videoThumbnailUrl: string | undefined;
  let isGif = false;

  const videoEl = el.querySelector('video') as HTMLVideoElement | null;
  if (videoEl) {
    hasVideo = true;

    // Prefer poster if available (good first frame for preview)
    if (videoEl.poster) {
      videoThumbnailUrl = videoEl.poster;
    } else if (videoEl.src) {
      videoThumbnailUrl = videoEl.src;
    }

    // Detect if it's a looping GIF-style video
    isGif = videoEl.loop || 
            (videoEl.src && videoEl.src.includes('gif')) ||
            !!el.querySelector('[aria-label*="GIF"]');
  }

  // tweet url
  const timeEl = el.querySelector('time');
  const linkEl = timeEl?.closest('a') as HTMLAnchorElement | null;
  const tweetUrl = linkEl ? `https://x.com${linkEl.getAttribute('href')}` : `https://x.com/${handle}`;

  return { 
    handle, 
    displayName, 
    text, 
    avatarUrl, 
    imageUrls, 
    tweetUrl, 
    isVerified,
    hasVideo,
    videoThumbnailUrl,
    isGif
  };
}

export function generateSuggestions(data: TweetData): { name: string; symbol: string } {
  const words = data.text
    .replace(/https?:\/\/\S+/g, '')
    .replace(/[^a-zA-Z0-9 ]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(w => w.length > 2);

  const stopWords = new Set(['the','and','for','you','are','this','that','with','have','from','not','but','what','all','were','when','your','can','said','there','use','each','which','she','how','will','other','about','out','many','then','them','these','some','her','him','his','has','had','its','they','was','our','been','who','did','get','may','now','way','new','like','just','know','take','into']);

  const meaningful = words.filter(w => !stopWords.has(w.toLowerCase()));
  const pool = meaningful.length > 0 ? meaningful : words;

  let name = '';
  if (pool.length === 0) {
    name = data.displayName || data.handle;
  } else if (pool.length === 1) {
    name = pool[0].charAt(0).toUpperCase() + pool[0].slice(1).toLowerCase();
  } else {
    const w1 = pool[0];
    const w2 = pool[Math.min(1, pool.length - 1)];
    name = w1.charAt(0).toUpperCase() + w1.slice(1).toLowerCase() +
           ' ' + w2.charAt(0).toUpperCase() + w2.slice(1).toLowerCase();
  }
  name = name.slice(0, 32);

  const symbolWords = pool.slice(0, 3);
  let symbol = symbolWords.map(w => w.charAt(0).toUpperCase()).join('');
  if (symbol.length < 2 && pool[0]) symbol = pool[0].slice(0, 4).toUpperCase();
  symbol = symbol.slice(0, 6);

  return { name, symbol };
}
