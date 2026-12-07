# Quotation dataset (TKT-016)

The initial preview contains five source-linked historical excerpts, not the proposed 365-record launch collection. The data is separate from the MIT software license; see docs/quotation-policy.md.

Each record has a stable ID, original excerpt, author, work title, source URL, location, publication year, reuse basis and supporting note. Preserve wording and punctuation of the chosen edition; only whitespace may be normalized. Excerpt boundaries need not form a complete sentence.

The validator checks ID uniqueness, required metadata, HTTPS URLs, policy year, puzzle length, ASCII letter diversity, permitted punctuation, and exact/near duplicate text. It cannot verify copyright, source accuracy, attribution, or semantic duplicates. Those require editorial review. Do not ship a new collection version without review and passing tests.

Freeze the ordered catalog when publishing a daily schedule; future additions must not silently alter historical puzzle identity. The daily selection strategy belongs to TKT-018.
