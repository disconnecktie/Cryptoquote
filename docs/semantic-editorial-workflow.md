# Semantic editorial screening

Offline catalog-building only. Every recommendation remains UNREVIEWED.

## Prepare
Run `python -m unittest discover -s scripts -p "test_*.py" -v`.
Prepare batches without network calls:

    python scripts/semantic_editorial.py --input quotation-candidates.triaged.json polish-candidates.v2.json --dry-run
    python scripts/semantic_editorial.py --input quotation-candidates.triaged.json polish-candidates.v2.json --output semantic-full-v2.jsonl --batch-size 20

For calibration add --sample-per-language 30 --seed 30 --batch-size 10 instead.
The deterministic bilingual sample is not a labeled benchmark.

## Execute
Set OPENAI_API_KEY locally. Choose an API model supporting JSON mode and max_completion_tokens.
Without --execute no network calls are made.

    python scripts/run_semantic_editorial.py --batches semantic-full-v2.jsonl --checkpoint semantic-full-v2.sqlite --model gpt-5.4-mini --max-requests 300 --workers 4 --execute --export semantic-full-v2.json

Use the same batch file, model and checkpoint to resume. Completed batches are skipped. Use a new export filename. --skip-unresolved skips previously attempted batches; --continue-validation-errors continues after invalid model responses, but stops on HTTP/transport failures. --retry-batch ID explicitly authorizes another paid attempt for a specific unresolved batch (repeat as needed). Preserve checkpoints and backups. Do not run multiple processes against one checkpoint. Incomplete runs with unresolved batches exit nonzero. Known failed usage is reported separately; interrupted or unrecorded attempts may incur additional charges. Request limits are not a hard dollar budget. Candidate text and context are transmitted to the API.

## Rubric V2
Standalone 30, substance 25, memorability 20, puzzle 15, readability 10. Each dimension 0–4. Reject fragments, editorial material, standalone below 2 or total below 50. Shortlist requires total at least 75, standalone, substance and memorability each at least 3, and no flags. Otherwise borderline. Duplicate detection belongs in subsequent catalog tooling, not model flags. No recommendation verifies attribution, rights or publication approval.

## Full run evidence (December 2026)
User-reported final run: 5,996 completed, zero unresolved, zero failures in final recovery. Successful usage: 2,328,116 prompt and 472,197 completion tokens. Known failed usage: 51,434 prompt and 9,273 completion tokens. Initial failure usage unavailable.
Full exported evaluation inventory independently counted: 5,996 distinct IDs; 2,230 shortlist, 3,013 borderline, 753 reject. English shortlist 1,958; Polish 272 (language inferred from ID prefix). Score >=85 among shortlist: 1,024. All remain editorial recommendations. Original 21-test suite passed locally; latest 25-test suite confirmation pending. No automatic import.
