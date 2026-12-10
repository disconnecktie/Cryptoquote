# Editorial triage

Run from the repository root:

```powershell
python -m unittest discover -s scripts -p "test_*.py"
python scripts/collect-polish-candidates.py --manifest scripts/polish-sources.pilot.json --output polish-candidates.v2.json --limit 150 --audit-output polish-candidates.v2.audit.json
```

The collector deduplicates eligible excerpts, then ranks by descending heuristic score and ascending stable candidate ID. Recognizable boilerplate and headings are excluded. The optional `--min-score` integer threshold filters lower scores; by default no score threshold applies. The optional audit retains every deduplicated eligible candidate, scores, flags, exclusion reason and selection disposition, including candidates over the limit. Per-source metrics are printed. The primary schema and original candidate records are unchanged.

Scores are heuristic: reflective vocabulary +3, generalization +2, preferred letter length +1, possible fragment -4, dialogue -1, speech attribution -3, context dependency -2, possible unbalanced punctuation -2, narrative indicator -3, specific numeric detail -1. V2 removes generic Polish person nouns from positive signals and expands narrative and reporting-verb detection. These are intentionally conservative hints, not grammatical parsing. These rules can miss good quotes and prioritize mediocre ones; inspect audit samples and tune against manual judgments. The audit does not retain text rejected by the preexisting extraction/eligibility or deduplication stages. Heading and boilerplate recognition is incomplete. English rules are available in the module but no English collector exists on main at implementation time.

All records remain UNREVIEWED. Scores are not source verification, copyright clearance, or editorial approval. Preserve the original baseline separately and review candidates for standalone meaning, authenticity, rights and puzzle suitability before production import.
