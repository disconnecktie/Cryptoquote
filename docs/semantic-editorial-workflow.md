# Semantic editorial screening

Offline catalog-building tooling only; no runtime game dependency. All recommendations remain UNREVIEWED. Preserve source candidate files for attribution and rights review.

## Prepare (no API calls)

Run the existing Python tests, then:

    python scripts/semantic_editorial.py --input quotation-candidates.triaged.json polish-candidates.v2.json --dry-run
    python scripts/semantic_editorial.py --input quotation-candidates.triaged.json polish-candidates.v2.json --output semantic-batches.jsonl --batch-size 20

The latter creates a local JSONL file, refusing to overwrite an existing one. The preparation step accepts both current candidate schemas and deduplicates identical IDs; conflicting input records fail. The older Polish v2 output predates final metadata fixes; regenerate from main if desired before screening.

## Pilot (paid only with explicit opt-in)

Set OPENAI_API_KEY in your local environment, not in source code or chat. Select a model available to your API project that supports JSON mode and max_completion_tokens. Replace MODEL below with that exact model identifier.

    python scripts/run_semantic_editorial.py --batches semantic-batches.jsonl --checkpoint semantic-review.sqlite --model MODEL --max-requests 2
    python scripts/run_semantic_editorial.py --batches semantic-batches.jsonl --checkpoint semantic-review.sqlite --model MODEL --max-requests 2 --execute --export semantic-pilot.json

Without --execute the runner makes no API calls. The second command permits two new requests, at most 40 candidates with the default batch size. Prepared batch order is by candidate ID; this is a smoke test, not a balanced quality calibration. Inspect the results and separately calibrate using a bilingual labeled sample before full processing. Candidates and available paragraph context are transmitted to the API.

## Resume and safeguards

Use the identical batch file, model and checkpoint on subsequent runs. Successful batches are skipped. Request limits apply per invocation; worker concurrency defaults to two. Each attempt is recorded before dispatch. An interrupted or failed attempt stops subsequent execution until manually reconciled; it is not automatically retried, since it may already have incurred cost. Keep a backup of the checkpoint and consult API usage before deciding whether to reset unresolved attempts. Do not run multiple processes against one checkpoint. Output export refuses to overwrite an existing file; use a new filename each time.

Token usage is reported for completed batches; it may omit failed requests that were billed. Request and completion-token caps are not a hard dollar budget. Set API project controls and check current model pricing before executing. Actual provider cost tracking, dollar-budget enforcement, local-model adapter, dedicated shortlist export and calibration tooling are follow-up work.

Scores range from 0 to 4 per dimension; weights are standalone 30, substance 25, memorability 20, puzzle 15, readability 10. Weighted score is calculated locally out of 100. Reject editorial material, standalone scores below 2 or total below 50; shortlist unflagged totals at least 75 and standalone at least 3; otherwise borderline. The thresholds are provisional and not calibrated. No recommendation verifies attribution, edition, public-domain status, suitability for publication or approval. Do not import these results directly into the game.
