#!/usr/bin/env python3
"""Collect review candidates, never automatically publish them."""
import argparse
import hashlib
import json
import pathlib
import re
import urllib.request
import urllib.error
from editorial_triage import rank_candidates

ROOT = pathlib.Path(__file__).resolve().parents[1]
MANIFEST = ROOT / "docs" / "quotation-sources.json"
ALLOWED = re.compile(r"^[\x20-\x7e\u2018\u2019\u201c\u201d\u2013\u2014]+$")
START = re.compile(r"^\*\*\* START OF (?:THE|THIS) PROJECT GUTENBERG EBOOK.*?\*\*\*\s*$", re.M | re.I)
END = re.compile(r"^\*\*\* END OF (?:THE|THIS) PROJECT GUTENBERG EBOOK.*?\*\*\*\s*$", re.M | re.I)

def collect(text, source):
    text = text.replace("\r\n", "\n").replace("\r", "\n")
    start = START.search(text)
    end = END.search(text)
    if not start or not end or end.start() <= start.end():
        raise ValueError("Missing ebook body markers")
    body = text[start.end():end.start()]
    seen = set()
    for paragraph in re.split(r"\n\s*\n", body):
        paragraph = " ".join(paragraph.split())
        if not paragraph or paragraph.startswith(("[", "_")):
            continue
        for match in re.finditer(r'(?:^|(?<=[.!?])\s+)([A-Z][^.!?]*[.!?])(?=\s|$)', paragraph):
            sentence = match.group(1)
            letters = re.findall(r"[A-Za-z]", sentence)
            if not (45 <= len(letters) <= 150 and len(set("".join(letters).lower())) >= 10):
                continue
            if re.search(r"\b(?:HathiTrust|Project Gutenberg|Internet Archive|Distributed Proofreaders|transcriber(?:'s|’s)? note|digitized|e-?book)\b", sentence, re.I):
                continue
            if not ALLOWED.fullmatch(sentence) or any(c in sentence for c in '[]_*<>'):
                continue
            normalized = re.sub(r"[^a-z0-9]", "", sentence.lower())
            if normalized in seen:
                continue
            seen.add(normalized)
            digest = hashlib.sha256(sentence.encode()).hexdigest()[:16]
            yield {
                "id": source["key"] + "-" + digest,
                "text": sentence,
                "author": source["author"],
                "sourceTitle": source["title"],
                "sourceUrl": source["sourceUrl"],
                "sourceLocation": "Exact sentence search in ebook; chapter and speaker pending review",
                "publicationYear": source["year"],
                "reuseBasis": "public-domain-us",
                "reuseNote": "Candidate from historical English work; exact edition and attribution pending review.",
                "reviewStatus": "pending",
                "context": paragraph,
            }

def triage(candidates, limit, min_score=None):
    # The existing English schema lacks originalLanguage. Adapt only for scoring,
    # then return the untouched original records, including reviewStatus and context.
    originals = {record["id"]: record for record in candidates}
    adapted = [{**record, "originalLanguage": "en"} for record in originals.values()]
    selected, audit, metrics = rank_candidates(adapted, limit, min_score)
    return ([originals[record["id"]] for record in selected],
            [{**row, "candidate": originals[row["candidate"]["id"]]} for row in audit],
            metrics)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=pathlib.Path, default=ROOT / "quotation-candidates.json")
    parser.add_argument("--cache", type=pathlib.Path, default=ROOT / ".quotation-source-cache")
    parser.add_argument("--per-source", type=int, default=150)
    parser.add_argument("--min-score", type=int, default=None)
    parser.add_argument("--audit-output", type=pathlib.Path)
    args = parser.parse_args()
    if args.audit_output and args.audit_output.resolve() == args.output.resolve():
        parser.error("Audit and candidate output must differ")
    if args.per_source < 1:
        parser.error("--per-source must be positive")
    args.cache.mkdir(parents=True, exist_ok=True)
    records, failures = [], []
    audit = []
    for source in json.loads(MANIFEST.read_text(encoding="utf-8")):
        path = args.cache / (str(source["ebook"]) + ".txt")
        try:
            if not path.exists():
                ebook = source["ebook"]
                urls = [
                    f"https://www.gutenberg.org/cache/epub/{ebook}/pg{ebook}.txt",
                    f"https://www.gutenberg.org/ebooks/{ebook}.txt.utf-8",
                ]
                for url in urls:
                    try:
                        with urllib.request.urlopen(url, timeout=60) as response:
                            data = response.read(8_000_001)
                        break
                    except urllib.error.HTTPError as exc:
                        if exc.code != 404 or url == urls[-1]:
                            raise
                if len(data) > 8_000_000:
                    raise ValueError("Source exceeds size limit")
                data.decode("utf-8-sig")
                path.write_bytes(data)
            text = path.read_text(encoding="utf-8-sig")
            candidates = list(collect(text, source))
            selected, rows, stats = triage(candidates, args.per_source, args.min_score)
            if args.audit_output:
                audit.extend(rows)
            print(f'{source["key"]}: triage {json.dumps(stats, sort_keys=True)}')
            records.extend(selected)
            print(f'{source["author"]}: {len(selected)} candidates from {len(candidates)} eligible sentences')
        except Exception as exc:
            failures.append(source["key"])
            print(f'{source["key"]}: FAILED: {exc}')
    args.output.write_text(json.dumps(records, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    if args.audit_output:
        args.audit_output.write_text(json.dumps({"schemaVersion": 1, "status": "UNREVIEWED", "audit": audit, "failures": failures}, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f'{len(records)} UNREVIEWED candidates written to {args.output}')
    if failures:
        raise SystemExit("Source failures: " + ", ".join(failures))

if __name__ == "__main__":
    main()
