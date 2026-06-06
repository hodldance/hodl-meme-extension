# Changelog

All notable changes to this project will be documented in this file.

## [1.2.0] - 2026-06-05

### Highlights

- Fixed post-launch UX: no more redirect only to creator profile. Now shows direct link to the new token page (`/token/0x...`).
- Added success screen inside the modal with:
  - Primary link to the launched token on HODL.DANCE
  - BSCScan transaction link
  - One-click tools to publish a nice launch announcement:
    - Copy ready-to-post text (includes token link + hashtags)
    - Download the preview image (current canvas with custom name/ticker)
    - Open X composer pre-filled with announcement text
- Robust token address extraction: improved log parsing (Interface + known topic) + fallback via public HODL API (`/api/tokens`) matching by creator + name/symbol.
- Version bumped in all required places.

## [1.1.0] - 2026-05-27

### Highlights

- Major architectural refactor (clean separation of concerns)
- Fixed core UX issue with tweet author name display
- Added proper X-style blue verified checkmark with parser detection
- Significantly improved tweet preview quality:
  - Better emoji rendering
  - Improved text wrapping
  - Link preview images support
  - GIF and video thumbnail support (poster-first)
  - More robust image loading
- Removed large base64 logo from source code
- Cleaner code structure and better maintainability

### Changed

- Version bumped to **1.1.0**
- Updated version in all 3 required locations (`package.json`, `manifest.json`, popup)

### Technical

- Created `src/content/tweetRenderer.ts`
- Created `src/content/launchService.ts`
- Created `src/lib/constants.ts`
- Enhanced `tweetParser.ts` with verified status + better media detection
- Improved Canvas rendering performance and visual quality

---

## Previous versions

See git history for changes before v1.1.0.
