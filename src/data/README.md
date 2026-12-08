# Quotation dataset (TKT-016)

The active annual catalog contains 365 historical quotations from 34 authors. The earlier five-record preview is a development fixture and is not the active daily collection.

The annual schedule uses each quotation once per 365-day cycle, anchored to January 1, 2027 UTC, with dates outside the first cycle wrapping around. Catalog difficulty labels are balanced as 110 easy, 182 medium and 73 hard; these are editorial classifications, separate from the player's selected assistance mode.

Each record has a stable ID, original excerpt, author, work title, source URL, location, publication year, reuse basis and supporting note. Preserve wording and punctuation of the chosen edition; only whitespace may be normalized. Excerpt boundaries need not form a complete sentence.

The validator checks ID uniqueness, required metadata, HTTPS URLs, policy year, puzzle length, ASCII letter diversity, permitted punctuation, and exact/near duplicate text. It cannot verify copyright, source accuracy, attribution, or semantic duplicates. Those require editorial review.

The December 2026 review replaced 15 owner-approved entries and retained 350 original quotation identities and schedule positions. Replacement entries have new IDs and distinct session identities so old guesses cannot be applied to changed ciphertext. Unchanged daily puzzle identities remain compatible. See the [editorial review](../../docs/editorial-review-2026-12.md) for the audit scope and remaining provenance limitations.

Do not ship a new collection version without editorial review and passing tests. Preserve unchanged IDs and scheduled positions; do not silently alter historical puzzle identity.

The quotation data is separate from the MIT software license. See the [quotation policy](../../docs/quotation-policy.md).
