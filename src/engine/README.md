# Cipher engine (TKT-015)

Pure TypeScript; no UI, storage, network or third-party dependencies.

- Mapping direction: uppercase plaintext A-Z to uppercase ciphertext A-Z, exactly 26 own data properties, bijective and no fixed points.
- generateMapping(seed): deterministic FNV-1a / Mulberry32 / Fisher-Yates with fixed-point rejection and bounded fallback. Returned mappings are frozen. Not security-grade randomness.
- dailySeed(date, quoteId): versioned JSON tuple, validated Gregorian date and stable quote identifier. No difficulty input. Calendar boundary and quotation selection belong to TKT-018.
- encrypt/decrypt: preserve ASCII letter case and all other characters verbatim, including punctuation, spaces, digits and Unicode. Dataset suitability for non-ASCII letters belongs to TKT-016.
- isCorrectSolution: compare the full decoded string, ignoring ASCII letter case only. Partial guesses and UI assignment conflicts belong to later puzzle-state work.

The v1 algorithm and seed format are compatibility contracts: changing them can change previously generated puzzles. Use versioned migration rather than silently changing the algorithm.

## Classical keyword-based generation

- keywordAlphabet removes repeated ASCII letters in first-occurrence order and appends unused A-Z letters.
- K1 keys plaintext; K2 keys ciphertext; K3 keys both with one word; K4 keys both with distinct keyed alphabets.
- generateKeyedMapping uses a seeded cyclic alignment search and explicitly rejects impossible fixed-point-free alignments.
- generateDailyMapping is the intended daily default for TKT-018. It selects a method and keyword(s) from an ordered caller-supplied pool, retries incompatible methods, and guarantees a K3 fallback. The pool and algorithm must be versioned/frozen for stable historical puzzles. Actual daily selection and curated keyword pool are future integration work, not included here.
- generateMapping remains available as the original random-shuffle alternative. Classical mappings are structurally more predictable and not suitable for security.
