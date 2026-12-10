# Polish quotation policy (TKT-135, ST-005)

## Scope and sources

Initial collection: original Polish-language historical works, not translated quotations. Prefer original editions, scans and reputable transcriptions: Wolne Lektury (https://wolnelektury.pl/api/ and https://wolnelektury.pl/info/zasady-wykorzystania/), Polona and Polish Wikisource as discovery and corroboration sources. Verify the exact passage against the identified edition. Quote aggregators and AI-generated wording are not evidence.

Conservative screening: publication through 1930 and author death through 1955; both must be documented, including last surviving coauthor if applicable. These are fixed initial screening cutoffs, not legal determinations. Review exact edition, editorial additions, translations, restoration of foreign copyrights, relevant jurisdictions (including Poland and US), attribution and source-specific reuse terms before approval. Exclude modern introductions, notes, footnotes and separately licensed editorial material. A library's public-domain label alone does not establish worldwide reuse. Consult https://guides.library.cornell.edu/copyright/publicdomain and https://cspd.law.duke.edu/publicdomainday/chart/. The software MIT license does not cover source texts.

## Candidate workflow

1. Create a local JSON manifest of individually screened works using the supplied example schema. Verify original language, author, dates, edition and rights evidence before downloading. Do not guess bibliographic details.
2. Run the offline-friendly Python collector. It accepts explicitly listed local UTF-8 text files or HTTPS text downloads from Wolne Lektury. Review source files for editorial headers, notes and licensing boilerplate before extraction. Results remain UNREVIEWED, never imported into application source.
3. Select meaningful standalone thoughts: wisdom, resilience, relationships, curiosity, ethics, humor and human nature. Reject incidental dialogue, plot fragments, dependence on characters or context, excessive archaic obscurity, offensive content, and generic filler. Prefer variety across authors, works and topics; do not impose quotas at the expense of quality.
4. Verify each selected excerpt verbatim against a stable source location (page, chapter, stanza or equivalent). Preserve original wording, case, diacritics and punctuation. NFC and whitespace normalization only; no transliteration or silent spelling modernization. Record source edition and rights evidence, author death year, reviewer and review date.
5. Apply structural checks: 25–180 Polish letters, at least 10 distinct letters, standard 32-letter alphabet, no Q/V/X or other unsupported letters, allowed punctuation consistent with daily resolver. Compare exact and near duplicates without stripping Polish diacritics; inspect semantic duplicates manually.
6. Approve 365 unique reviewed records only after linguistic, editorial, provenance and rights review. Freeze stable IDs, dataset and schedule versions, keyword pool and epoch. Verify every slot with the Polish generator and preserve English schedule/identity. No production enablement until all release gates pass.

## Collection commands

From repository root, copy `scripts/polish-sources.example.json` to a private local manifest, replace the empty source list with verified entries and run:

```powershell
python scripts/collect-polish-candidates.py --manifest polish-sources.json --output polish-candidates.json --limit 150
```

Use local source paths relative to the manifest or approved direct HTTPS TXT URLs. The collector reports source failures and exits nonzero if any fail, but writes successful candidates for review. Candidate locations are raw line ranges in the retrieved file, not verified edition page numbers. Keep the source hash for verification; no downloaded full texts or unreviewed output should be committed. Review workflow and candidate manifest are separate from the production catalog.

The automated filters cannot verify authorship, provenance, rights, language fluency, contextual meaning or semantic uniqueness. No candidate is automatically approved.
