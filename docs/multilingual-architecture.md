# Multilingual architecture — TKT-135 / ST-001

Status: proposed for review. Baseline: v1.1.2, f4f858cda08f6aa895304e65bf5ecee5d1b6f282. This document defines the first implementation boundary; it does not enable Polish in production.

## Decisions

One static React/TypeScript application, no new runtime services. English remains the default and only enabled language until Polish content, localization and release validation are complete. The UI language and puzzle language initially switch together. Theme and first-visit preferences may remain global; daily puzzle state and statistics must be isolated. Use stable internal identifiers rather than translated strings for difficulty, status, hint kinds and message keys.

### Configuration contract

Proposed typed registry (module paths and names may evolve during implementation):

- LanguageId: initially 'en' | 'pl'.
- Alphabet profile: ordered uppercase symbols, normalization and case-fold policy, symbol membership, tokenization and supported keyword validation. Engine receives this profile explicitly; it never imports UI or catalog data.
- Puzzle profile: language ID, catalog and stable quotation IDs, dataset/schedule versions, UTC epoch, ordered schedule and keyword pool/version, seed strategy, difficulty assessment policy and assistance resources.
- Locale profile: typed message dictionary, interpolation/plural rules, document language, display formatting, on-screen keyboard rows and card labels. Keep message IDs separate from translated strings.
- Storage profile: session namespace and version, validation against the active puzzle/alphabet, history enumeration policy.
- Availability: only complete, reviewed profiles may be selectable in production. Test fixtures are not release catalogs.

Alphabet order is deterministic, not derived from browser locale sorting. English: ABCDEFGHIJKLMNOPQRSTUVWXYZ. Polish: AĄBCĆDEĘFGHIJKLŁMNŃOÓPRSŚTUWYZŹŻ. Polish input uses NFC and alphabet-specific case folding; diacritics are distinct symbols, never stripped. Normalize before tokenization so tile indices, hint positions, solution comparison and persisted selections agree. English retains existing ASCII case and non-letter behavior, including existing handling of punctuation. For Polish v1, reject quotation text with unsupported alphabetic characters (including Q/V/X) during editorial validation rather than exposing letters unencrypted or silently rewriting quotations. Preserve original author/source metadata, including foreign characters. Document and test permitted punctuation separately. A future expansion of the alphabet requires a new puzzle compatibility version.

### Compatibility invariants

English must preserve the exact existing ordered catalog/schedule, epoch (2027-01-01 UTC), wrap behavior, keyword pool/order, random stream and seed serialization, keyed method selection, hint selection, ciphertext, puzzle ID (including editorial replacement exception), and storage key. Keep default engine calls backward compatible during refactoring. Capture baseline fixtures from the pinned commit before changing behavior; compare all 365 schedule slots plus wrap/boundary dates, mappings, puzzle IDs and pre-solved substitutions. Do not regenerate existing English records or migrate them destructively.

Polish uses independent versioned seed and schedule contracts, explicitly including language identity (proposed seed tuple ['cryptoquote-cipher-v1','pl',date,quoteId]). Choose and document a stable epoch before publishing. Difficulty never changes the daily quotation or cipher. Generalize random rotations and keyed alignments to alphabet size, preserve deterministic retry/fallback semantics and verify K1–K4 and randomized mappings across seeds. Polish puzzle IDs include a language marker and independent version metadata.

English keeps cryptoquote:daily:v1: plus the existing puzzle ID and existing version-1 payload. Polish uses a disjoint namespace such as cryptoquote:daily:pl:v1: plus its versioned puzzle ID. History scans only the selected language's prefix, reconstruct that language's daily puzzle, and validate the complete key and record; deduplicate dates only within a language. Prefer retaining the English namespace instead of copying or deleting legacy records. Language preference uses a separate versioned key; invalid/unavailable values fall back to English. Switch by persisting the outgoing session/clock, then remount the language-keyed gameplay session with its own history, selected tile, undo/redo, cooldown, clue history and active clock. Ensure outgoing effects cannot write into the incoming namespace. No cross-language stats or timer leakage.

### Source audit and implementation boundaries

| Module | Baseline assumption | Planned change |
| --- | --- | --- |
| src/engine/cipher.ts | ASCII substitution, fixed 26, ASCII keywords | Explicit alphabet profile; preserve English defaults and seeded outputs |
| src/data/quotation.ts | ASCII normalization and suitability; US public-domain-only schema | Language-aware duplicate/suitability validation, documented provenance policy; keep English validator behavior |
| src/data/annual-catalog.ts, quotes.ts | One English catalog | Separate versioned Polish catalog and ordered schedule |
| src/puzzles/daily.ts | Single catalog/epoch/keyword pool; ASCII frequency; English patterns | Select profile explicitly; independent schedule/seed/assistance |
| src/puzzles/play.ts | ASCII assignment and candidate construction; English errors | Profile-aware symbols and typed/localized errors |
| src/puzzles/experience.ts | Occurrence-based navigation | Reuse; feed normalized alphabet tokens |
| src/puzzles/storage.ts | ASCII guesses, 26 cap, ASCII hint IDs and selection extraction | Alphabet-aware validation and namespace, preserve English legacy payload |
| src/puzzles/statistics.ts | Single prefix and date-keyed history | Language-filtered reconstruction, isolated summaries |
| src/puzzles/hints.ts | ASCII extraction, English single letters/doubles/contractions, English frequency messages | Shared structural strategies plus reviewed language rules and message templates; omit inapplicable English contraction strategy in Polish |
| src/App.tsx | Single mounted daily session, English messages/keyboard/tracker, Ctrl/Alt rejection | Language-keyed session lifecycle; use event.key and AltGraph handling, preserve shortcuts and avoid composition interference |
| src/components, src/puzzles/shareCard.ts, share.ts | English UI, accessible labels and fixed SOLVED tile layout | Typed localized copy, plural rules, language tag, responsive layouts, diacritic-capable fonts, localized spoiler-free cards |
| index.html, public/manifest.webmanifest | Static shell metadata | Review document language and install/share metadata; keep public routing stable |

Do not rely on browser locale sorting for deterministic puzzle output. Retain existing English hint ordering where applicable. For Polish, use reviewed frequency references, short words, digraphs and inflection patterns; structural repeated-letter and partial-word logic remains shared. Never infer Polish contractions from English rules. Hint IDs remain stable within a puzzle and storage decoding must accept supported symbols. Keep 30-second cooldown and assistance gating unchanged.

Polish keyboard must support every symbol via touch and physical input, including AltGr combinations (often exposed as Ctrl+Alt). Only consume valid printable alphabet keys while the puzzle is active; respect composition, unrelated shortcuts, focused controls and dialogs. Preserve automatic advancement by occurrence index. Test real devices and keyboard layouts as well as browser simulations.

## Work sequence and release gates

1. Land this design and capture English compatibility fixtures. Generalize pure engine with tests for both alphabets.
2. Generalize gameplay, daily profile, storage and history with internal Polish test fixtures; test switching, migration compatibility and timers. Do not expose unfinished Polish to production.
3. Build independent catalog and keyword pool. Require actual source verification, documented legal reuse (including translation/edition rights as applicable), owner editorial approval and 365 unique suitable quotes. Automated checks are not proof of provenance.
4. Localize UI, assistance and cards, including accessible labels, document language, pluralization, font coverage and mobile layout. Fluent speaker reviews Polish copy, clues and quotations.
5. Full regression and supported-device matrix, physical mobile/keyboard and screen-reader validation, documentation and reviewed gateway deployment. Record evidence against TKT-135. Release version proposed v1.2.0; no production pin change until acceptance.

## Open review decisions

Confirm Polish epoch and ordered schedule before launch; select provenance sources and jurisdiction/reuse policy before collection; choose supported browser/device matrix and identify fluent reviewer. The 365-quote and review gates remain mandatory. No implementation or acceptance criteria are claimed complete by this design alone.
