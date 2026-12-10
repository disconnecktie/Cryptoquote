# TKT-016 candidate sourcing

The manifest currently lists 34 historical English-language source entries, including translations and collected editions. Bibliographic landing pages were located and checked; exact edition, excerpt, speaker, context, and international reuse remain editorial review tasks. The 1905 ninth edition of Bartlett's Familiar Quotations (https://www.gutenberg.org/ebooks/27889) is a discovery aid, not primary attribution evidence.

Run from the repository root with Python 3:

    python scripts/collect-quotation-candidates.py

The script downloads plain text into a local cache, strips the outer ebook header/license, extracts mechanically eligible sentences, and ranks eligible candidates using shared deterministic editorial triage before selecting up to 150 per source with paragraph context and pending review status. It does not modify the game catalog. Download or parsing failures are reported and exit nonzero. Do not commit source cache or unreviewed output.

Review each selected sentence for complete standalone meaning, actual speaker/author, original chapter, exact historical edition and date, offensive or unsuitable content, and legal reuse. Reject editorial material, dialogue with uncertain speaker, quotations of third parties, fragments, and ambiguous attribution. Preserve original wording. Review near duplicates across authors, then run existing validateQuotations against the approved catalog. The manifest dates are original work dates, not independently verified dates of every transcription. No candidate is approved solely by extraction.

Target: 365 approved records. No dataset version change until approval and release validation. Existing five preview quotes remain unchanged. US public-domain cutoff verified against https://guides.library.cornell.edu/copyright/publicdomain; this does not establish worldwide clearance.

Thoreau ebook 205 combines Walden (1854) and Civil Disobedience (1849); identify the actual work and correct its publication year during review. Wollstonecraft ebook 3420 supplies a plain-text edition. The collector tries the alternate UTF-8 endpoint after a 404.

## Expansion batch 1
Six additional authors, emphasizing philosophical and reflective prose. Translation dates are provisional historical edition dates and must be checked against the actual English text before approval. Aim for 30–40 authors and no more than 5% of final records from one author. Prefer standalone memorable statements over narrative filler. Existing cached sources and deterministic samples remain unchanged.

## Consolidated expansion
21 additional author sources (34 total). Manifest dates remain provisional, particularly collected editions and translations. Review actual historical edition, named translator, chapter and speaker; Seneca is an adaptation, not a direct translation, and should be attributed as such or excluded. Keller, Eliot, Stevenson and other collected editions include material by editors or other writers; reject such passages unless independently sourced. Gibran's fictional speaker should be identified. Collector now rejects obvious modern digitization references; this is not a substitute for editorial review. Existing cached books remain usable. Re-running can change candidate samples because the modern-reference filter runs before sampling.

## Editorial triage integration

From the repository root:

    python -m unittest discover -s scripts -p "test_*.py" -v
    python scripts/collect-quotation-candidates.py --output quotation-candidates.triaged.json --audit-output quotation-candidates.audit.json --per-source 150

The existing English array schema, candidate IDs, text, paragraph context, attribution and pending review status remain unchanged. Language is supplied internally for scoring only. Optional `--min-score` filters low scores; no threshold applies by default. The audit contains all mechanically eligible, deduplicated candidates and their score, flags, exclusion and disposition. Extraction-stage exclusions are not retained. See scripts/EDITORIAL_TRIAGE.md for scoring limitations. No score constitutes editorial approval or legal clearance. Keep the original baseline and source cache local. Historical manifest dates and reuseBasis fields are provisional screening metadata, not verified rights determinations.
