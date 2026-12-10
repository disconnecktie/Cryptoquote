# Catalog review construction

Build a verification-ready inventory from the original English and Polish candidate files and the completed V2 semantic export. No API calls are made.

    python scripts/build_catalog_review.py --input quotation-candidates.triaged.json polish-candidates.v2.json --evaluations semantic-full-v2-final.json --dry-run

Replace --dry-run with --output catalog-review-v1.json to export. Existing output files are never overwritten. Keep all original inputs and evaluation checkpoints.

The builder requires exact candidate coverage, unique evaluation IDs, matching semantic fingerprints, matching recomputed scores and recommendations, and unreviewed status. Original candidate records are preserved verbatim inside audit entries. Semantic fingerprints cover the fields used in evaluation, not all provenance metadata; matching fingerprints do not establish source authenticity.

Default minimum score 75; priority score 85. Only SHORTLIST recommendations enter the queue. --author-cap N optionally limits each author independently per language; omitted means no cap. Reserves and all other dispositions remain in the audit. Highest score wins exact normalized same-language text duplicates, with ID as deterministic tie-breaker. Normalization retains Polish diacritics but ignores punctuation and whitespace. Duplicate alternate provenance remains in audit. Near matches at --similarity 0.92 are flagged against earlier higher-ranked distinct shortlist records; they are not removed automatically. This is a character similarity heuristic, not semantic equivalence. Queue order is descending score, then ID; source groups enable review by work.

Puzzle characteristics are descriptive letter/word statistics, not a calibrated difficulty rating. No source is fetched, no attribution or reuse rights are verified, and no quotation is approved. The output is an intermediate review format, not the production game schema. Production conversion and verified approval gates are subsequent work. All outputs remain UNREVIEWED.

Run tests with:

    python -m unittest discover -s scripts -p "test_*.py" -v

## Validation results

User-confirmed local regression suite: 30 tests passed. Full inventory execution reported 5,996 candidates, 2,230 queued (1,958 English and 272 Polish), 1,024 priority, 1,206 standard, 3,766 not selected, no exact duplicate exclusions and one near-duplicate flagged. Default settings: minimum 75, priority 85, no author cap, similarity 0.92. All records remain unreviewed. Source retrieval and attribution/reuse verification are not performed by this builder.
