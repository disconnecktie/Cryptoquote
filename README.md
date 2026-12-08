# Cryptoquote

**A new quotation. A new challenge. Every day.**

Cryptoquote is a free daily substitution puzzle built independently using Telaryn's AI-assisted project management workflow. Decode a historical quotation by replacing encrypted letters with their original letters, then discover the author and source.

[Play today's Cryptoquote](https://telaryn.app/cryptoquote/)

**Latest source release:** v1.1.2. Production updates are deployed separately through Telaryn.

![Cryptoquote — daily puzzles, free to play](public/social-card.png)

## Features

- 365 curated historical quotations from 34 authors, with source links and a deterministic annual rotation.
- Three difficulty modes: Easy (one solved letter, frequency analysis, common patterns and contextual hints), Medium (one solved letter), and Hard (no hints).
- Physical and on-screen keyboards, substitution tracking, undo/redo and reset.
- Automatic advancement from the selected occurrence to the next unfilled letter.
- Browser-local progress, active solving time, completion statistics and streaks; no account required.
- Theme-aware achievement cards for Stories (1080 × 1920) and portrait feeds (1080 × 1350), with preview, native image sharing where supported and PNG download.
- Countdown to the next daily challenge after completing or revealing a puzzle. New puzzles arrive at midnight UTC.
- Dark, Light and Kruszynko themes, first-visit help, and responsive desktop and mobile layouts.
- Home-screen installation metadata and icons for supported browsers. Internet access is required; no offline service worker.

## What's new in v1.1.2

Automatic advancement is standard in every difficulty. It proceeds from the actual selected occurrence, skips filled letters, wraps around the quotation, and keeps keyboard focus and the active cursor aligned. The selected occurrence survives reloads; legacy sessions remain compatible. Manual corrections remain available.

## What's new in v1.1.1

Contextual clues now prioritize nearly completed words and skip resolved double letters, repeated-letter patterns and apostrophe endings. Previously delivered clues remain recorded across guesses, Reset and reload, so the coach prefers new relevant guidance until the available clues are exhausted. Existing cooldown and usage statistics are unchanged. Tracked in Telaryn TKT-134.

## What's new in v1.1.0

Easy mode includes an **I'm Stuck** coach that highlights useful letters or words and provides contextual deduction guidance. Repeated requests explore alternative clues before cycling; changing a guess clears the previous clue. The coach never assigns or reveals a solution letter, and requires no network calls. A visible 30-second cooldown prevents rapid requests; usage and the cooldown deadline persist with the daily session, including after reload or Reset. Local statistics show today's requests, lifetime requests and average requests per completed Easy solve. Previous sessions remain compatible; v1.1.1 retains clue selection history in the daily session. The timer, scoring and achievement format are unchanged. Tracked in Telaryn TKT-134.

## What's new in v1.0.3

A single Share result button opens the achievement card preview; separate text sharing and copying controls have been retired. The next-puzzle countdown now appears directly below the page header once an attempt ends, including after reload.

## What's new in v1.0.2

Successfully completed puzzles can generate spoiler-free achievement cards entirely in the browser. Choose Story or Feed, preview the image, share through a supported native file-sharing flow or save the PNG. The existing text sharing and copy options remain available. A printed game URL is included; it is not a clickable link inside the image. Instagram availability depends on the device and browser.

## What's new in v1.0.1

The annual catalog received a full editorial screening and 15 owner-approved quotation replacements. The remaining 350 quotation identities and scheduled positions were preserved. This release also adds the countdown, optional auto-advance, improved sharing, branded link previews, home-screen metadata, timer pauses during confirmation prompts, a scoped favicon, and version information in About.

See the [editorial review](docs/editorial-review-2026-12.md) for scope and verification limitations.

## Development

Requires Node.js 22.12+ and npm.

```sh
npm ci
npm run dev
```

Open http://127.0.0.1:5173/cryptoquote/.

### Verification

```sh
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

Foundation CI runs type checking, unit tests, the production build and Playwright browser tests. Build output is in `dist/`.

## Architecture and deployment

Built with React, TypeScript and Vite. The cipher, daily schedule and browser-local session handling are independent of Telaryn's authenticated services. The production application is served under `/cryptoquote/` through Telaryn's gateway, which builds a pinned Cryptoquote commit. Merging into this repository does not automatically deploy production.

- [Architecture](docs/architecture.md)
- [Quotation sourcing and review policy](docs/quotation-policy.md)
- [Dataset documentation](src/data/README.md)
- [Local storage and statistics](docs/local-storage.md)

## Licensing

The software is licensed under the [MIT License](LICENSE). Historical quotation texts have separately documented US public-domain reuse bases; the software license does not claim ownership of them or establish worldwide copyright clearance. See the quotation policy for details.
