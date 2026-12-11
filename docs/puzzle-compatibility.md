# Daily puzzle identity and compatibility

The date boundary is midnight UTC. All difficulties share the same daily quotation and mapping; assistance alone changes.

## Cipher contract

The English alphabet is the ordered A–Z sequence. Polish uses the ordered 32-letter alphabet defined in src/engine/alphabet.ts, including nine distinct diacritics and excluding Q, V and X. Polish text is normalized to NFC; English retains its legacy normalization behavior. Only exact supported upper/lower symbols are folded. Punctuation and unsupported characters pass through the substitution engine; catalog validation limits which characters may be published.

The daily generator uses FNV-1a over UTF-16 and a seeded Mulberry32 stream to choose a classical keyed alignment (K1–K4). Every mapping is a complete bijection without fixed points; incompatible alignments are retried, and K3 can provide a valid fallback. This is not a secure cipher or a secret random generator.

The seed format, alphabet order, ordered keyword pool, deterministic algorithm and quotation identity must remain stable for already-issued puzzles. Do not substitute a different RNG, sort keywords or normalize legacy English text without a deliberate compatibility plan.

## English schedule

The annual schedule is a fixed permutation of 365 IDs anchored to January 1, 2027 UTC. Dates before or after that cycle wrap with nonnegative modulo. The legacy seed is the JSON array of cipher version, date and quotation ID. The legacy session ID combines schedule, dataset and keyword versions with the date; December 2026 editorial replacements additionally include their replacement ID. Unchanged entries retain their legacy identities.

## Polish schedule

The Polish seed adds a language discriminator to the same versioned seed contract. Session IDs include pl, schedule version, dataset version, keyword version, quote ID and date.

Dates before December 11, 2026 UTC use the original beta resolver (epoch December 10, one quotation). From December 11 onward, the rotation resolver uses the fixed twelve-entry schedule with its own version tokens. It wraps on December 23, 2026 UTC. Both resolvers remain available so historical sessions and statistics can be reconstructed. The schedule is checked for unique IDs and exact catalog coverage at initialization.

## Change checklist

- Preserve existing resolver inputs for already-issued dates.
- Use new IDs for changed historical wording, and a new schedule/version boundary for future rotations.
- Choose activation before the first affected UTC date is issued; never silently move an active epoch.
- Verify the boundary, full-cycle uniqueness and wrap, language separation, solve checking, historical ciphertext and IDs.
- Verify historical session restoration and statistics with the language-specific resolver.
- Do not use the English-only catalog validator as proof of Polish editorial clearance.

The [data README](../src/data/README.md) and [quotation policy](quotation-policy.md) describe publication requirements.
