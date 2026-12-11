# Local editorial workspace

Keep generated evidence and paid screening checkpoints outside the tracked application tree. Use workspace/collection/en, workspace/collection/pl, workspace/cache, workspace/screening, workspace/verification, workspace/editorial (batches, shortlists and benchmarks), workspace/clearance and workspace/archive. Preserve original bytes, source snapshots and SQLite checkpoint companion files. Stop collectors and evaluators before moving artifacts. Back up important review evidence separately; Git ignores workspace.

Existing script defaults are unchanged for compatibility. Supply explicit input/output paths and cache options for new runs. Do not move tracked source manifests, tests or production data. Existing root-level workflow commands in older documentation refer to the original layout; after migration substitute the corresponding workspace paths.

From the repository root, for example:

    python scripts/catalog_clearance.py apply --packet workspace/clearance/clearance-packet-v1.json --decisions workspace/clearance/clearance-decisions-v1.json --output workspace/clearance/clearance-results-v1.json

The Polish shortlist belongs in workspace/editorial/shortlists and review batches belong in workspace/editorial/batches. They are recommendations, not publication approvals. Keep original evidence and avoid overwriting decisions.

The collection and verification cache directories can be moved into workspace/cache; future collection invocations must use their respective supported cache arguments or will recreate default caches in the root. Inspect each script's --help first. Do not delete the originals until copies or moves are verified.

## Maintenance backlog

1. Extend the deployed twelve-entry Polish rotation toward a monthly rotation: edition-specific evidence, explicit owner approval, stable scheduling and browser regression coverage.
2. Literary styling is deployed; future visual changes should preserve theme alignment, responsive layout, focus and achievement sharing. See [literary style](literary-style.md).
3. TKT-136 code documentation pass: cipher invariants, scheduling and session identity, storage migration, hint selection, localization, editorial contracts and deployment. Explain rationale and invariants rather than narrating obvious code. Keep behavior changes in separate PRs.
4. Telaryn-wide visual audit is a separate project: inventory routes and shared components, establish a token and component baseline, migrate incrementally, and preserve existing behavior and accessibility.
