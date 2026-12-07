# Cryptoquote architecture — initial foundation

## Decision
A static React + TypeScript application built with Vite. The browser performs puzzle selection, substitution, solving and local persistence. There is no MVP backend, account system or database. The public build uses /cryptoquote/ as its base path.

## Planned boundaries
- engine: pure cipher generation, encryption and validation, with no DOM or storage dependency.
- data: curated quotations and provenance, licensed separately from application code.
- puzzles: deterministic daily selection and difficulty assistance.
- components and hooks: accessible solving interface and state orchestration.
- storage: versioned, namespaced local storage; no access to Telaryn session data.

## Security and deployment
No Telaryn core API, credentials, database or authentication dependency. No runtime third-party requests are required. A separately built static artifact will be routed at /cryptoquote/ by an independently controlled hosting configuration. Hosting, response headers, cookie scope and same-origin risk must be reviewed before deployment: a URL path is not a browser security boundary. Client-side solutions are inspectable; the MVP is not an anti-cheat system. Never include secrets or private infrastructure details in this public repository.

## MVP scope
One daily quote and mapping shared across difficulties; assistance differs by mode. Difficulty is not a cipher seed input. Preserve progress on easier difficulty, credit easiest used, and exclude reveals from solved statistics. Support accessible keyboard/touch input, undo/redo/reset, attribution after solving, local progress and stats, and spoiler-free sharing. Practice and archives, accounts, sync, custom puzzles and leaderboards are deferred.

## Pending decisions
Daily date boundary, stable dataset versioning, storage failure handling, quotation reuse policy, and production routing/security review. These must be resolved in their relevant tickets. This PR establishes only the application shell and tooling.
