# Source snapshot verification

Verify the queued catalog candidates against the same manifest-bound works used by the collectors. This stage does not use AI and never approves quotations.

    python scripts/verify_catalog_sources.py --catalog catalog-review-v1.json --fetch-missing --output source-verification-v1.json

Without --fetch-missing, only local caches are read. Existing English collector cache is reused (.quotation-source-cache); Polish snapshots are stored in .polish-verification-cache. Download only from the allowlisted HTTPS library hosts. Existing cached snapshots are never overwritten. Preserve these caches for reproducibility. Use a new output filename for each run. If a Polish snapshot differs from the collection hash, investigate before approving; matching text alone does not resolve the discrepancy. English collection did not record source hashes, so original snapshot identity cannot be independently confirmed.

The report records SHA-256 of the catalog and each retrieved source, retrieval origin, manifest edition metadata, normalized case-sensitive text occurrences, containing paragraph and line ranges, and agreement with original recorded locations where available. Whitespace and NFC normalization are allowed, not punctuation substitution or rewriting. Gutenberg searches are restricted to the ebook body; Polish TXT files are searched as collected, including possible editorial material. Source errors and absent text produce explicit exceptions in the report and a nonzero exit. Hash drift, ambiguous occurrences and recorded-location mismatch are evidence for review, not proof of failure or approval.

Manifest metadata is carried forward, not independently verified. Text occurrence does not establish authorship, speaker identity, edition or translator identity, rights eligibility or editorial quality. All attribution, reuse and editorial statuses remain UNREVIEWED. No game files are modified. Subsequent approval must independently check edition/translator rights and attribution, including embedded quotes, introductions, adaptations and modern editorial material.

    python -m unittest discover -s scripts -p "test_*.py" -v

## Full inventory validation

User-reported execution: 2,230 of 2,230 queued excerpts matched across 41 source works. All 272 Polish excerpts matched both recorded source hash and recorded paragraph location. The 1,958 English excerpts had neither original hash nor original line range recorded. No missing text or source errors reported. This validates text occurrence only. Local 35-test regression confirmation remains pending.
