# Polish quotation collection pilot

Seven works by six authors, selected for a mix of fiction, essays, criticism and poetry. Direct TXT endpoints were inspected through the web on 2026-12-09; the local Python download run has not yet been executed. The manifest records the source edition and historical publication year separately. Collection is not approval. Later transcriptions may contain protected editorial additions; verify the exact original passage, author dates and applicable rights before reuse.

From the repository root:

```powershell
python scripts/collect-polish-candidates.py --manifest scripts/polish-sources.pilot.json --output polish-candidates.json --limit 150
```

Maximum 1,050 candidates, actual yield unknown. Do not commit the raw collection output. Check any source failures; the collector writes partial results and exits nonzero on failure. Review the output for incidental dialogue, editorial boilerplate, source boundaries, and dependence on plot context. Upload the JSON for the next editorial pass. Expand the source pool after measuring yield and quality; target additional female authors and aphoristic or philosophical texts. Do not use quotations from modern notes or introductions, and do not mistake a character's speech for the author's personal belief.

Production catalog and schedule remain unchanged.
