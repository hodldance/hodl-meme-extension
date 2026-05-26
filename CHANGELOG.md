# Changelog

All notable changes to this project will be documented in this file.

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
