# Cryptoquote architecture

Cryptoquote is a static React 19, TypeScript and Vite application. The browser performs puzzle selection, encryption, solving, persistence, statistics and achievement rendering. There is no game backend or account requirement.

## Module boundaries

| Location | Responsibility |
| --- | --- |
| src/engine | Alphabet profiles, deterministic keyed substitutions, mapping validation and solution comparison; no DOM or storage dependency. |
| src/data | Versioned quotation catalogs, schedules and source provenance. |
| src/puzzles/daily.ts | UTC date selection, puzzle identity, ciphertext, attribution and difficulty assistance. |
| src/puzzles/play.ts and input.ts | Immutable guess transitions, locked hints, undo/redo and alphabet-aware keyboard input. |
| src/puzzles/storage.ts, statistics.ts, activeClock.ts | Validated browser-local sessions, summaries and foreground timing. |
| src/puzzles/hints.ts and polishHints.ts | Read-only contextual coaching in each language. |
| src/localization | Language profiles, daily resolver selection and translated interface/share copy. |
| src/App.tsx and src/components | React state orchestration, keyboard/touch interface, dialogs, theme selection and achievement export. |
| src/styles/global.css | Theme tokens, responsive layout and literary ornament. |

## Runtime flow

1. Read the stored language and theme preferences, falling back to English and Dark.
2. Resolve the current UTC date through the selected language profile. A fixed quotation schedule and deterministic keyed cipher produce the daily puzzle.
3. Restore the matching session only after validating its identity, guesses, history and status. Otherwise start fresh.
4. Apply guesses through the pure play-state functions; repeated encrypted letters share a substitution. UI selection uses ordered letter occurrences rather than character offsets.
5. Recheck complete candidates against the cipher. Persist progress and checkpoint active time. Credit the easiest assistance mode used; a reveal is not a solve.
6. On completion show attribution and source, and optionally render a spoiler-free achievement PNG locally. The next-puzzle countdown uses the next UTC midnight.

Difficulty is not a cipher seed input. See [compatibility](puzzle-compatibility.md) and [local storage](local-storage.md).

## Deployment and trust boundaries

Vite builds static assets into dist/ with base /cryptoquote/. Telaryn's frontend Dockerfile fetches an explicitly pinned Cryptoquote commit, verifies the checkout SHA, runs npm ci, type checking, unit tests and the build, and copies dist into the gateway's /cryptoquote/ directory. Source merges do not automatically publish production. See the [maintainer workflow](maintainability.md).

There is no runtime dependency on Telaryn's authenticated API or database. A shared origin is nevertheless a shared browser security boundary: a URL path alone does not isolate cookies or origin storage. Do not read Telaryn credentials or add secrets to this public repository. Hosting and headers must be evaluated in the gateway's own security review.

The cipher is a recreational substitution puzzle, not cryptographic protection. Solutions and local records can be inspected or modified; statistics are personal, not authoritative competition records. Accounts, synchronization, archives and leaderboards remain outside the current scope.

## Visual and editorial boundaries

See [literary style](literary-style.md), [quotation policy](quotation-policy.md), and [catalog documentation](../src/data/README.md). Language-specific text and provenance are separate from the MIT software license.
