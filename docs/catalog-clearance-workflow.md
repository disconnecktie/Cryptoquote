# Catalog clearance

Prepare an offline packet from the exact catalog and source verification report:

    python scripts/catalog_clearance.py prepare --catalog catalog-review-v1.json --verification source-verification-v1.json --output clearance-packet-v1.json --decisions-template clearance-decisions-v1.json

The packet includes complete candidate and source evidence, stable evidence fingerprints, risk flags, and source-level review metadata. Risk flags are conservative heuristics, not attribution findings. An unflagged quotation is not approved. The current fiction/translation cues are specific to the pilot manifest titles and do not comprehensively classify new sources. Context cues may flag nearby unrelated speech or commentary. No external rights evidence is retrieved or verified.

The decision template starts empty. Reviewers append explicit decisions to sources and candidates. Copy IDs and fingerprints from the packet. For example (illustrative placeholders only; not actual evidence or approval):

```json
{
  "sourceId": "<sourceId>",
  "evidenceFingerprint": "<source evidenceFingerprint>",
  "reviewer": "<reviewer>",
  "reason": "<review rationale>",
  "reuseDecision": "APPROVE",
  "edition": "<verified edition>",
  "translatorOrAdapter": "<verified contributor, or none>",
  "jurisdiction": "<reviewed jurisdiction>",
  "rightsBasis": "<documented legal basis>",
  "evidenceUrls": ["https://example.org/replace-with-real-evidence"]
}
```

Candidate decisions require id, evidenceFingerprint, reviewer, reason, attributionDecision, editorialDecision, and displayAttribution for approved attribution. Each decision is APPROVE, HOLD or REJECT. Source approval requires actual evidence, including translation/adaptation and edition-specific rights; metadata in the manifest alone is insufficient. URLs are recorded, not independently validated by this script. Candidate review must account for embedded quotations, dialogue, context and exceptions. Do not approve multiple candidates simply because their source is cleared.

    python scripts/catalog_clearance.py apply --packet clearance-packet-v1.json --decisions clearance-decisions-v1.json --output clearance-results-v1.json

All three explicit gates must be approved for CLEARED. Source drift forces HOLD even with all approvals; resolve snapshot discrepancies before regenerating the packet. Missing decisions stay UNREVIEWED unless another gate is HOLD or REJECT. REJECT takes precedence. Fingerprints bind decisions to the packet and evidence, not to independently authenticated reviewers. Keep original snapshots, packet and decision files; use new result filenames for subsequent runs. This is a local review artifact, not a production catalog or legal certification. Production export must separately enforce clearance and retain attribution and provenance.

    python -m unittest discover -s scripts -p "test_*.py" -v

## Full inventory validation

User-confirmed regression suite: all 40 tests passed. Full packet generation reported 41 sources and 2,230 candidates; 1,123 flagged and 1,107 unflagged. Flagged by language: English 944, Polish 179. Risk flag counts (overlapping): context attribution cue 474, translated/adapted source 573, quotation/dialogue marks 42, fiction/verse 192, near duplicate 2, multiple occurrences 3. No source drift flags reported. Decision template starts with zero source and quotation decisions. These results establish successful packet generation, not independent rights or attribution clearance.
