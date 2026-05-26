# 🪩 Meme It! — From Tweet to Token

**Launch memecoins directly from any X/Twitter tweet in seconds.**

[![Version](https://img.shields.io/badge/version-1.1.0-1d9bf0)](https://github.com/your-org/hodl-meme-extension)
[![Chrome Extension](https://img.shields.io/badge/Chrome-Extension-orange)](https://developer.chrome.com/docs/extensions/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

---

## The Problem

Launching a memecoin is usually painful:

- You have to create an image
- Write a description
- Generate a token name and ticker
- Go through a complicated launch process

Most of the time the best ideas come from **tweets** — but turning a tweet into a token is slow and disconnected.

---

## The Solution

**Meme It!** changes that.

With one click on any tweet, you get a beautiful, high-quality preview of the tweet as a memecoin launch card. You can adjust the details and launch directly onto [HODL.DANCE](https://hodl.dance) (BNB Chain) — all without leaving X.

From Tweet to Token in seconds.

---

## ✨ Key Features

- **One-click button** — "🪩 Meme It!" appears directly under tweets on X.com
- **Stunning live preview** — 1000×1000 canvas that looks like a real tweet (with author name, @handle, images, link previews, and even GIF/video thumbnails)
- **Smart suggestions** — Automatic token name and ticker based on the tweet content
- **Verified accounts** — Shows the official X blue checkmark when detected
- **Wallet integration** — Connect MetaMask or Rabby, switch to BNB Chain, and launch with optional initial buy
- **Beautiful & fast** — Premium UI that matches both X and HODL.DANCE branding

---

## 📸 Screenshots

> The extension features a high-quality canvas preview that makes every launch feel special.

(Insert screenshots here — you can find great examples in the official article:  
[From Tweet to Token – How Meme It! Changes the Way Memecoins Are Born](https://hodldance.medium.com/from-tweet-to-token-how-meme-it-changes-the-way-memecoins-are-born-50c5bb355142))

---

## 🚀 Installation

### For Users

1. Download the latest release
2. Unzip the file
3. Go to `chrome://extensions`
4. Enable **Developer mode**
5. Click **Load unpacked** and select the folder

### For Developers

```bash
git clone https://github.com/your-org/hodl-meme-extension.git
cd hodl-meme-extension
npm install
npm run build
```

Load the `dist/` folder as an unpacked extension.

---

## 🛠 Development

```bash
npm run build          # Full production build
npm run build:content  # Build only the content script (useful during development)
```

**Important**: The version must be updated in **3 places**:
- `package.json`
- `public/manifest.json`
- `src/popup/main.tsx`

---

## 🏗 Project Structure

```
src/
├── content/               # Main logic + beautiful canvas renderer
│   ├── tweetRenderer.ts   # All canvas drawing (the heart of the preview)
│   ├── launchService.ts   # Upload + smart contract interaction
│   └── ...
├── lib/
│   ├── tweetParser.ts     # Extracts data from tweets + generates suggestions
│   └── constants.ts
├── background/            # Handles logo uploads (CORS bypass)
└── popup/                 # React popup
```

---

## How It Works (Simplified)

1. Extension injects a button next to every tweet
2. Click → parses the tweet and renders a premium canvas preview
3. User customizes token details
4. Connects wallet → image is uploaded → transaction is sent
5. After confirmation → redirected to HODL.DANCE profile

---

## Tech Stack

- TypeScript + React
- Vite (multi-target Chrome Extension build)
- Canvas 2D API
- Ethers.js v6
- Manifest V3

---

## Contributing

We welcome contributions, especially around:

- Improving the tweet preview (quotes, better video/GIF handling, layout)
- Making the parser more robust against X.com changes
- UI/UX polish

Feel free to open an issue or pull request.

---

## Links

- [HODL.DANCE](https://hodl.dance)
- [HODL.DANCE Docs](https://docs.hodl.dance)
- [Read the Article](https://hodldance.medium.com/from-tweet-to-token-how-meme-it-changes-the-way-memecoins-are-born-50c5bb355142)

---

## License

MIT

---

**Built with ❤️ for the memecoin community and HODL.DANCE**
