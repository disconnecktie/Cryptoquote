# Maintainer workflow

TKT-136 tracks the December 2026 documentation and maintainability review in Telaryn. GitHub hosts implementation branches, PRs and CI; Telaryn is the project-management source of truth.

## Setup and quality gates

Install Node.js 22.12 or newer and npm. From the repository root:

    npm ci
    npm run dev

Open http://127.0.0.1:5173/cryptoquote/. Before merge:

    npm run typecheck
    npm test
    npm run build
    npx playwright install chromium
    npm run test:e2e -- --reporter=list

The browser suite starts the built preview on port 4173 and the development server on 4174; stop conflicting servers first. Build before running the suite. Unit tests live in src and tests/unit; browser tests live in tests/e2e. For console capture use the shell's log redirection or PowerShell Tee-Object.

## Release

Use a short-lived branch and a reviewed PR referencing the Telaryn ticket. After a successful squash merge, deploy runtime changes through a separate Telaryn PR updating both SHA references in frontend/Dockerfile on release/source-candidate. The gateway validates the checked-out SHA and builds Cryptoquote independently. Deploy through the established Telaryn production workflow; verify the public /cryptoquote/ route. Documentation-only changes do not require a production rebuild.

Do not move an already-issued puzzle boundary or overwrite historical catalog records. See [compatibility](puzzle-compatibility.md). Keep generated editorial evidence in the ignored workspace; see [editorial workspace](editorial-workspace.md).

## Commenting conventions

Explain invariants, trust boundaries, compatibility requirements and surprising decisions. Avoid narrating syntax or duplicating obvious type information. Update comments with code changes. Do not mix broad formatting rewrites or behavioral refactors into documentation-only work.

## Follow-up candidates (not implemented by TKT-136)

| Candidate | Evidence and proposed scope |
| --- | --- |
| Extract game orchestration | App.tsx combines persistence, clock, hint lifecycle, selection and UI rendering. Consider focused hooks after regression coverage; do not change state lifecycle casually. |
| Consolidate theme tokens | global.css and shareCard.ts carry parallel color definitions. Consider a shared representation with browser and canvas coverage. |
| Consolidate interface copy | App.tsx contains a separate English difficulty description table alongside localization/messages.ts. Review equivalent strings before removing duplication. |
| Review obsolete CSS | global.css retains .advance-preference rules although auto-advance is standard. Verify repository-wide usage before deletion. |
| Consolidate historical validators | quotation.ts is English-only while the Polish resolver validates alphabet/schedule separately. Consider explicit language-aware editorial checks without altering existing catalogs. |
| Review cross-tab persistence | storage is last-write-wins and active clocks are independent. Evaluate concurrency separately if required. |

These are review findings, not a claim that all candidate code is unused. Preserve existing behavior until separate tickets are approved.
