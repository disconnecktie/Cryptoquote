#!/usr/bin/env python3
"""Collect candidate excerpts only. No approval or copyright inference."""
import argparse
import hashlib
import json
import re
import sys
import unicodedata
from pathlib import Path
from editorial_triage import rank_candidates
from urllib.parse import urlparse
from urllib.request import HTTPRedirectHandler, Request, build_opener

ALPHABET = frozenset("AĄBCĆDEĘFGHIJKLŁMNŃOÓPRSŚTUWYZŹŻ")
LOWER = frozenset(c.lower() for c in ALPHABET)
PUNCT = frozenset("0123456789" + "".join(chr(i) for i in range(32, 127) if not chr(i).isalpha()) + "‘’‚“”„–—…")
MAX_BYTES = 12 * 1024 * 1024


def normalize(text):
    return unicodedata.normalize("NFC", " ".join(text.split()))


def eligible(text):
    letters = [c.upper() for c in text if c in ALPHABET or c in LOWER]
    return (25 <= len(letters) <= 180 and len(set(letters)) >= 10
            and all(c in ALPHABET or c in LOWER or c in PUNCT for c in text))


def https_url(value, direct=False):
    parsed = urlparse(value)
    if parsed.scheme != "https" or not parsed.hostname or parsed.username or parsed.password:
        raise ValueError("Expected HTTPS URL without credentials")
    if direct and not (parsed.hostname == "wolnelektury.pl" or parsed.hostname.endswith(".wolnelektury.pl")):
        raise ValueError("Direct downloads restricted to Wolne Lektury")
    if direct and not parsed.path.lower().endswith(".txt"):
        raise ValueError("Direct source must be a TXT URL")
    return value


class SafeRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        https_url(newurl, direct=True)
        return super().redirect_request(req, fp, code, msg, headers, newurl)


def validate_source(source):
    for key in ("id", "author", "title", "edition", "sourceUrl", "rightsEvidence"):
        if not isinstance(source.get(key), str) or not source[key].strip():
            raise ValueError("Missing " + key)
    if not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", source["id"]):
        raise ValueError("Invalid source ID")
    if source.get("originalLanguage") != "pl":
        raise ValueError("Original Polish text required")
    for key, ceiling in (("publicationYear", 1930), ("authorDeathYear", 1955)):
        if type(source.get(key)) is not int or not 1 <= source[key] <= ceiling:
            raise ValueError("Outside screening cutoff: " + key)
    https_url(source["sourceUrl"])
    if bool(source.get("textFile")) == bool(source.get("textUrl")):
        raise ValueError("Specify exactly one of textFile or textUrl")
    if source.get("textUrl"):
        https_url(source["textUrl"], direct=True)


def read_source(source, directory):
    if source.get("textFile"):
        with (directory / source["textFile"]).open("rb") as handle:
            raw = handle.read(MAX_BYTES + 1)
    else:
        opener = build_opener(SafeRedirect())
        request = Request(source["textUrl"], headers={"User-Agent": "Cryptoquote editorial collector/1.0"})
        with opener.open(request, timeout=30) as response:
            https_url(response.geturl(), direct=True)
            raw = response.read(MAX_BYTES + 1)
    if len(raw) > MAX_BYTES:
        raise ValueError("Source exceeds size limit")
    return raw.decode("utf-8-sig"), hashlib.sha256(raw).hexdigest()


def excerpts(text):
    # Preserve raw line locations; do not join across blank paragraph breaks.
    # Sentence boundaries are heuristic; manual review checks abbreviations and context.
    lines = text.splitlines()
    paragraph = []
    start = 1
    for index, line in enumerate(lines + [""], 1):
        if line.strip():
            if not paragraph:
                start = index
            paragraph.append(line)
            continue
        if not paragraph:
            continue
        block = normalize(" ".join(paragraph))
        for sentence in re.split(r'(?<=[.!?…])\s+', block):
            if eligible(sentence):
                yield sentence, start, index - 1
        paragraph = []


def collect(source, text, digest, limit, *, min_score=None, audit=None, metrics=None):
    unique = {}
    for sentence, start, end in excerpts(text):
        key = "".join(c.upper() for c in sentence if c in ALPHABET or c in LOWER or c.isascii() and c.isdigit())
        if key in unique:
            continue
        candidate_id = "pl-" + source["id"] + "-" + hashlib.sha256(sentence.encode("utf-8")).hexdigest()[:20]
        unique[key] = {
            "id": candidate_id, "text": sentence, "author": source["author"],
            "sourceTitle": source["title"], "sourceUrl": source["sourceUrl"],
            "sourceLocation": f"Raw source lines {start}-{end} (unverified)",
            "publicationYear": source["publicationYear"], "authorDeathYear": source["authorDeathYear"],
            "edition": source["edition"], "rightsEvidence": source["rightsEvidence"],
            "originalLanguage": "pl", "sourceSha256": digest, "status": "UNREVIEWED"
        }
    selected, rows, stats = rank_candidates(unique.values(), limit, min_score)
    if audit is not None:
        audit.extend(rows)
    if metrics is not None:
        metrics.update(stats)
    return selected, len(unique)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--manifest", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--limit", type=int, default=150)
    parser.add_argument("--min-score", type=int, default=None)
    parser.add_argument("--audit-output", type=Path)
    args = parser.parse_args()
    if args.audit_output and args.audit_output.resolve() == args.output.resolve():
        parser.error("Audit and candidate output must differ")
    if args.limit < 1:
        parser.error("--limit must be positive")
    manifest = json.loads(args.manifest.read_text(encoding="utf-8-sig"))
    sources = manifest.get("sources")
    if manifest.get("schemaVersion") != 1 or not isinstance(sources, list) or not sources:
        parser.error("Manifest must have schemaVersion 1 and a nonempty sources list")
    records, failures, ids = [], [], set()
    audit = []
    for source in sources:
        label = source.get("id", "unknown") if isinstance(source, dict) else "unknown"
        try:
            validate_source(source)
            if label in ids:
                raise ValueError("Duplicate source ID")
            ids.add(label)
            text, digest = read_source(source, args.manifest.parent)
            stats = {}
            selected, total = collect(source, text, digest, args.limit, min_score=args.min_score,
                                      audit=audit if args.audit_output else None, metrics=stats)
            print(f"{label}: triage {json.dumps(stats, sort_keys=True)}")
            if not total:
                raise ValueError("No eligible candidates")
            records.extend(selected)
            print(f"{label}: {len(selected)} candidates from {total} eligible excerpts")
        except (OSError, ValueError, TypeError, AttributeError) as exc:
            failures.append({"source": label, "error": str(exc)})
            print(f"{label}: FAILED: {exc}", file=sys.stderr)
    args.output.write_text(json.dumps({"schemaVersion": 1, "status": "UNREVIEWED", "candidates": records, "failures": failures}, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    if args.audit_output:
        args.audit_output.write_text(json.dumps({"schemaVersion": 1, "status": "UNREVIEWED", "audit": audit, "failures": failures}, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"{len(records)} UNREVIEWED candidates written to {args.output}")
    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(main())
