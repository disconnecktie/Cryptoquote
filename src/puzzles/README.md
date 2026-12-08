# Daily puzzles (TKT-018)

The preview schedule rolls over at midnight UTC. Dates use Gregorian YYYY-MM-DD, with a fixed scheduling epoch of 2027-01-01. Negative day offsets are supported for development. Quotation IDs are ranked by a stable FNV-1a hash of the schedule version and ID, with lexical ID tie breaking. The day offset modulo the catalog size selects one quote. Each complete cycle uses every quote exactly once; cycles repeat the same order. A single-record catalog necessarily repeats daily. Catalog changes can alter the schedule, so the ordered release catalog and version must be frozen before launch; preview identities are not promised to persist into release.

The cipher seed contains date and quote ID, never difficulty. Classical K1-K4 generation uses the versioned ordered keyword pool, with the engine's documented fallback. The public puzzle ID includes schedule, dataset, keyword-pool versions and date.

Hard provides no pre-solved letters or analysis. Medium and Easy share the same one pre-solved substitution (selected deterministically from letters present in ciphertext); Easy also gets ciphertext letter counts and general English pattern references. Assistance never changes the ciphertext.

The public puzzle view excludes plaintext, quote ID, mapping and attribution. The check method returns attribution only for a correct full solution. This is a presentation boundary, not an anti-cheat or security boundary: the static browser bundle includes quotation data and algorithm. The UI must not expose source text, attribution, or private mapping before completion. The future reveal action must not call successful-completion logic or award solved credit.

No unlimited practice path is implemented. Difficulty switching, persisted progress, timer, reveal handling, and statistics belong to the later interface/persistence tickets. Preview catalog provenance and final release schedule remain outstanding under TKT-016 and release preparation.
