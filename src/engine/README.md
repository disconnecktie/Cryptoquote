# Cipher engine (TKT-015)

Pure TypeScript; no UI, storage, network or third-party dependencies.

- Mapping direction: uppercase plaintext A-Z to uppercase ciphertext A-Z, exactly 26 own data properties, bijective and no fixed points.
- generateMapping(seed): deterministic FNV-1a / Mulberry32 / Fisher-Yates with fixed-point rejection and bounded fallback. Returned mappings are frozen. Not security-grade randomness.
- dailySeed(date, quoteId): versioned JSON tuple, validated Gregorian date and stable quote identifier. No difficulty input. Calendar boundary and quotation selection belong to TKT-018.
- encrypt/decrypt: preserve ASCII letter case and all other characters verbatim, including punctuation, spaces, digits and Unicode. Dataset suitability for non-ASCII letters belongs to TKT-016.
- isCorrectSolution: compare the full decoded string, ignoring ASCII letter case only. Partial guesses and UI assignment conflicts belong to later puzzle-state work.

The v1 algorithm and seed format are compatibility contracts: changing them can change previously generated puzzles. Use versioned migration rather than silently changing the algorithm.
