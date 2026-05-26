# 🪩 Meme It! — From Tweet to Token

**Launch memecoins directly from any X/Twitter tweet in seconds.**

[![Version](https://img.shields.io/badge/version-1.1.0-1d9bf0)](https://github.com/hodldance/hodl-meme-extension)
[![Chrome Extension](https://img.shields.io/badge/Chrome-Extension-orange)](https://developer.chrome.com/docs/extensions/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

---

## The Problem

Launching a memecoin is usually painful and time-consuming:

- Creating a good image
- Writing a description
- Coming up with a name and ticker
- Going through a complicated launch form

The best memecoin ideas often come from **tweets**, but turning a tweet into a token has always been slow and disconnected from the original idea.

---

## The Solution

**Meme It!** solves this.

With a single click on any tweet, the extension generates a beautiful, high-quality canvas preview of the tweet as a memecoin launch card. You can fine-tune the details and launch directly on [HODL.DANCE](https://hodl.dance) (BNB Chain) — without ever leaving X.

**From Tweet to Token in seconds.**

---

## ✨ Key Features

- **One-click button** — A clean "🪩 Meme It!" button appears directly under tweets on X.com
- **Stunning live preview** — 1000×1000 canvas that faithfully recreates the tweet (real author name + @handle, images, link previews, GIFs & video thumbnails)
- **Official X blue checkmark** — Automatically detected and displayed for verified accounts
- **Smart suggestions** — Token name and ticker are automatically generated from the tweet content
- **Wallet integration** — Connect MetaMask or Rabby, switch to BNB Chain, and launch with optional initial buy
- **Premium UX** — Clean, fast interface that feels native to both X and HODL.DANCE

---

## 📸 Screenshots

### Tweet Button
![🪩 Meme It! button visible under a tweet on X.com](assets/screenshots/tweet-button.webp)

### Launch Modal with Canvas Preview
![Modal showing a high-quality canvas preview of the tweet before launching the memecoin](assets/screenshots/launch-modal.webp)

> Screenshots from the official article: [From Tweet to Token – How Meme It! Changes the Way Memecoins Are Born](https://hodldance.medium.com/from-tweet-to-token-how-meme-it-changes-the-way-memecoins-are-born-50c5bb355142)

---

## 🚀 Installation

### For Users

1. Go to the [Releases](https://github.com/hodldance/hodl-meme-extension/releases) page
2. Download the latest `.zip` file
3. Unzip it
4. Open `chrome://extensions`
5. Enable **Developer mode** (top right)
6. Click **Load unpacked** and select the unzipped folder

### For Developers

```bash
git clone https://github.com/hodldance/hodl-meme-extension.git
cd hodl-meme-extension
npm install
npm run build
```

Then load the `dist/` folder as an unpacked extension in Chrome.

---

## 🛠 Development

```bash
npm run build           # Full production build (all targets)
npm run build:content   # Build only the content script
```

**Important**: The version must be manually updated in **three places**:
- `package.json`
- `public/manifest.json`
- `src/popup/main.tsx`

---

## 🏗 Project Structure

```
hodl-meme-extension/
├── assets/
│   └── screenshots/           # Images used in README
├── src/
│   ├── content/               # Main logic + canvas renderer
│   │   ├── tweetRenderer.ts   # Renders the tweet preview card
│   │   ├── launchService.ts   # Handles logo upload + transaction
│   │   └── ...
│   ├── lib/
│   │   ├── tweetParser.ts
│   │   └── constants.ts
│   ├── background/
│   └── popup/
├── public/
│   └── manifest.json
└── package.json
```

---

## How It Works (Simplified)

1. The extension injects a "🪩 Meme It!" button next to every tweet on X.com
2. Clicking the button parses the tweet and renders a premium canvas preview
3. The user can edit token details
4. After connecting a wallet, the preview image is uploaded and the launch transaction is sent
5. On success, the user is redirected to their profile on HODL.DANCE

---

## Tech Stack

- TypeScript + React
- Vite (multi-target build for Chrome Extensions)
- Canvas 2D API
- Ethers.js v6
- Manifest V3

---

## Contributing

Contributions are welcome!

Areas where help is especially appreciated:
- Further improvements to the tweet preview (better quote rendering, video handling, layout)
- Making the tweet parser more resilient to X.com DOM changes
- UI/UX refinements

Feel free to open an issue or pull request.

---

## Links

- [HODL.DANCE](https://hodl.dance)
- [HODL.DANCE Docs](https://docs.hodl.dance)
- [Read the Article](https://hodldance.medium.com/from-tweet-to-token-how-meme-it-changes-the-way-memecoins-are-born-50c5bb355142)

---

## License

MIT License

---

**Built with ❤️ for the memecoin community and HODL.DANCE**
