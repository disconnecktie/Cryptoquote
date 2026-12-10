#!/usr/bin/env python3
"""Verify text occurrence and location, not authorship, rights or approval."""
import argparse
import hashlib
import importlib
import json
import pathlib
import re
import unicodedata
from collections import Counter, defaultdict
from urllib.parse import urlparse
from urllib.request import HTTPRedirectHandler, Request, build_opener
from urllib.error import HTTPError

english = importlib.import_module("collect-quotation-candidates")
polish = importlib.import_module("collect-polish-candidates")
ROOT = pathlib.Path(__file__).resolve().parents[1]


def sha(raw):
    return hashlib.sha256(raw).hexdigest()


def normalize(text):
    return unicodedata.normalize("NFC", " ".join(text.split()))


def source_index(en_path, pl_path):
    index = {}
    for lang, records in (("en", json.loads(en_path.read_text(encoding="utf-8-sig"))),
                          ("pl", json.loads(pl_path.read_text(encoding="utf-8-sig"))["sources"])):
        for source in records:
            if lang == "pl":
                polish.validate_source(source)
            elif type(source["ebook"]) is not int or source["ebook"] <= 0:
                raise ValueError("Invalid ebook identifier")
            key = (lang, source["sourceUrl"], source["title"])
            if key in index:
                raise ValueError("Duplicate source manifest key")
            index[key] = source
    return index


def allowed(url, lang):
    p = urlparse(url)
    hosts = {"www.gutenberg.org", "gutenberg.org"} if lang == "en" else {"wolnelektury.pl", "www.wolnelektury.pl"}
    if p.scheme != "https" or p.hostname not in hosts or p.username or p.password or p.port not in (None, 443):
        raise ValueError("Source URL outside allowed hosts")
    return url


class Redirect(HTTPRedirectHandler):
    def __init__(self, lang):
        self.lang = lang

    def redirect_request(self, req, fp, code, msg, headers, newurl):
        allowed(newurl, self.lang)
        return super().redirect_request(req, fp, code, msg, headers, newurl)


def retrieve(source, lang, en_cache, pl_cache, allow_network=False):
    if lang == "en":
        ebook = source["ebook"]
        path = en_cache / (str(ebook) + ".txt")
        urls = [f"https://www.gutenberg.org/cache/epub/{ebook}/pg{ebook}.txt",
                f"https://www.gutenberg.org/ebooks/{ebook}.txt.utf-8"]
    else:
        if not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", source["id"]):
            raise ValueError("Invalid source ID")
        path = pl_cache / (source["id"] + ".txt")
        urls = [source["textUrl"]] if source.get("textUrl") else []
    limit = 12 * 1024 * 1024
    if path.exists():
        with path.open("rb") as handle:
            raw = handle.read(limit + 1)
        origin = "LOCAL_CACHE"
    else:
        if not allow_network:
            raise ValueError("Source cache missing; use --fetch-missing explicitly")
        if not urls:
            raise ValueError("No approved download URL")
        for url in urls:
            allowed(url, lang)
            try:
                with build_opener(Redirect(lang)).open(Request(url, headers={"User-Agent": "Cryptoquote source verification/1.0"}), timeout=60) as response:
                    origin = allowed(response.geturl(), lang)
                    raw = response.read(limit + 1)
                break
            except HTTPError as exc:
                if exc.code != 404 or url == urls[-1]:
                    raise
        if len(raw) > limit:
            raise ValueError("Source exceeds size limit")
        raw.decode("utf-8-sig")
        path.parent.mkdir(parents=True, exist_ok=True)
        with path.open("xb") as handle:
            handle.write(raw)
    if len(raw) > limit:
        raise ValueError("Source exceeds size limit")
    return raw, origin


def paragraphs(text, lang):
    lines = text.splitlines()
    start, end = 0, len(lines)
    if lang == "en":
        # Use the same body markers as the collector, not licensing headers.
        canonical = "\n".join(lines)
        a, b = english.START.search(canonical), english.END.search(canonical)
        if not a or not b or b.start() <= a.end():
            raise ValueError("Missing ebook body markers")
        start = canonical.count("\n", 0, a.end())
        if a.end() and canonical[a.end()-1] == "\n":
            start += 0
        end = canonical.count("\n", 0, b.start())
    block = []
    first = 0
    for i in range(start, end + 1):
        line = lines[i] if i < end else ""
        if line.strip():
            if not block:
                first = i + 1
            block.append(line)
        elif block:
            yield first, i, normalize(" ".join(block))
            block = []


def verify_candidate(candidate, blocks, digest, lang):
    quote = normalize(candidate["text"])
    matches = [(first, last, block) for first, last, block in blocks if quote in block]
    occurrences = sum(block.count(quote) for _, _, block in matches)
    expected = candidate.get("sourceSha256")
    hash_status = "NOT_RECORDED" if not expected else "MATCH" if expected == digest else "CHANGED"
    recorded = re.fullmatch(r"Raw source lines (\d+)-(\d+) \(unverified\)", candidate.get("sourceLocation", ""))
    location_status = "NOT_RECORDED" if not recorded else "MATCH" if any(
        (first, last) == tuple(map(int, recorded.groups())) for first, last, _ in matches) else "MISMATCH"
    return {"id": candidate["id"], "textStatus": "MATCH" if matches else "NOT_FOUND",
            "occurrences": occurrences, "sourceHashStatus": hash_status,
            "recordedLocationStatus": location_status,
            "matches": [{"firstLine": a, "lastLine": b, "paragraph": c} for a, b, c in matches],
            "attributionStatus": "UNREVIEWED", "reuseStatus": "UNREVIEWED",
            "editorialStatus": "UNREVIEWED"}


def verify(catalog, index, en_cache, pl_cache, fetch=False):
    if catalog["status"] != "UNREVIEWED":
        raise ValueError("Expected unreviewed catalog")
    rows = {i["candidate"]["id"]: i for i in catalog["audit"]}
    queue = catalog["reviewQueue"]
    if len(rows) != len(catalog["audit"]) or len(set(queue)) != len(queue):
        raise ValueError("Duplicate IDs in catalog")
    if set(queue) != {k for k, i in rows.items() if i["disposition"] in {"PRIORITY", "STANDARD"}}:
        raise ValueError("Review queue mismatch")
    groups = defaultdict(list)
    for key in queue:
        item = rows[key]
        c = item["candidate"]
        groups[(item["language"], c["sourceUrl"], c["sourceTitle"])].append(c)
    results, sources = [], []
    for key, candidates in sorted(groups.items()):
        lang, url, title = key
        source = index.get(key)
        report = {"language": lang, "sourceUrl": url, "sourceTitle": title,
                  "manifestMetadata": source, "candidateCount": len(candidates)}
        try:
            if source is None or any(c["author"] != source["author"] for c in candidates):
                raise ValueError("Source manifest or author mismatch")
            raw, origin = retrieve(source, lang, en_cache, pl_cache, fetch)
            digest = sha(raw)
            blocks = list(paragraphs(raw.decode("utf-8-sig"), lang))
            if not blocks:
                raise ValueError("Empty source body")
            report.update({"sourceSha256": digest, "retrievalOrigin": origin, "status": "READ"})
            results.extend(verify_candidate(c, blocks, digest, lang) for c in candidates)
        except (OSError, ValueError, KeyError) as exc:
            report.update({"status": "SOURCE_ERROR", "error": str(exc)})
            results.extend({"id": c["id"], "textStatus": "SOURCE_ERROR",
                            "attributionStatus": "UNREVIEWED", "reuseStatus": "UNREVIEWED",
                            "editorialStatus": "UNREVIEWED"} for c in candidates)
        sources.append(report)
        print(f"{lang}: {title}: {report['status']} ({len(candidates)})", flush=True)
    return {"schemaVersion": 1, "status": "UNREVIEWED",
            "summary": {"candidates": len(results), "sources": len(sources),
                        "textStatuses": dict(Counter(r["textStatus"] for r in results)),
                        "sourceHashStatuses": dict(Counter(r.get("sourceHashStatus", "UNAVAILABLE") for r in results)),
                        "locationStatuses": dict(Counter(r.get("recordedLocationStatus", "UNAVAILABLE") for r in results))},
            "sources": sources, "results": results}


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--catalog", type=pathlib.Path, required=True)
    p.add_argument("--output", type=pathlib.Path, required=True)
    p.add_argument("--english-manifest", type=pathlib.Path, default=ROOT / "docs/quotation-sources.json")
    p.add_argument("--polish-manifest", type=pathlib.Path, default=ROOT / "scripts/polish-sources.pilot.json")
    p.add_argument("--english-cache", type=pathlib.Path, default=ROOT / ".quotation-source-cache")
    p.add_argument("--polish-cache", type=pathlib.Path, default=ROOT / ".polish-verification-cache")
    p.add_argument("--fetch-missing", action="store_true")
    a = p.parse_args()
    if a.output.exists():
        p.error("Use a new output filename")
    raw = a.catalog.read_bytes()
    report = verify(json.loads(raw.decode("utf-8-sig")), source_index(a.english_manifest, a.polish_manifest),
                    a.english_cache, a.polish_cache, a.fetch_missing)
    report["catalogSha256"] = sha(raw)
    with a.output.open("x", encoding="utf-8") as f:
        json.dump(report, f, ensure_ascii=False, indent=2)
    print(json.dumps(report["summary"], indent=2))
    return 1 if report["summary"]["textStatuses"].get("SOURCE_ERROR") or report["summary"]["textStatuses"].get("NOT_FOUND") else 0


if __name__ == "__main__":
    raise SystemExit(main())
