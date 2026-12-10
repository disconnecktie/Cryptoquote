#!/usr/bin/env python3
"""Build an unapproved, provenance-preserving catalog review inventory."""
import argparse
from collections import Counter, defaultdict
from difflib import SequenceMatcher
import json
import pathlib
import re
import unicodedata

from semantic_editorial import RUBRIC_VERSION, load_candidates, validate_evaluation


def normalize(text):
    return "".join(c for c in unicodedata.normalize("NFC", text).casefold() if c.isalnum())


def characteristics(text):
    letters = [c for c in unicodedata.normalize("NFC", text).lower() if c.isalpha()]
    words = re.findall(r"[^\W\d_]+", text.lower(), re.UNICODE)
    counts = Counter(letters)
    return {"letters": len(letters), "distinctLetters": len(counts),
            "words": len(words), "oneLetterWords": sum(len(w) == 1 for w in words),
            "repeatedWords": len(words) - len(set(words)),
            "mostFrequentLetterShare": round(max(counts.values(), default=0) / max(1, len(letters)), 4)}


def build(paths, evaluation_path, minimum=75, priority=85, author_cap=None, similarity=.92):
    if not 0 <= minimum <= priority <= 100 or not 0 < similarity <= 1:
        raise ValueError("Invalid thresholds")
    if author_cap is not None and author_cap < 1:
        raise ValueError("Author cap must be positive")
    normalized = {c["id"]: c for c in load_candidates(paths)}
    originals = {}
    for path in paths:
        data = json.loads(path.read_text(encoding="utf-8-sig"))
        for c in data if isinstance(data, list) else data["candidates"]:
            if c["id"] in originals and originals[c["id"]] != c:
                raise ValueError("Conflicting original record: " + c["id"])
            originals[c["id"]] = c
    data = json.loads(evaluation_path.read_text(encoding="utf-8-sig"))
    if data["rubricVersion"] != RUBRIC_VERSION or data["status"] != "UNREVIEWED":
        raise ValueError("Unexpected evaluation version or status")
    evaluations = {}
    for row in data["evaluations"]:
        key = row["id"]
        if key not in normalized or key in evaluations:
            raise ValueError("Unknown or repeated evaluation: " + key)
        checked = validate_evaluation({k: row[k] for k in ("id", "scores", "flags", "reason")}, normalized[key])
        if checked != row:
            raise ValueError("Evaluation mismatch: " + key)
        evaluations[key] = row
    if set(evaluations) != set(normalized):
        raise ValueError("Evaluation coverage is incomplete")
    order = sorted(evaluations, key=lambda k: (-evaluations[k]["weightedScore"], k))
    seen = {}
    unique = defaultdict(list)
    counts = Counter()
    audit = []
    queue = []
    for key in order:
        e = evaluations[key]
        c = normalized[key]
        lang = c["language"]
        author_key = (lang, unicodedata.normalize("NFC", c["author"]).casefold().strip())
        item = {"candidate": originals[key], "evaluation": e, "language": lang,
                "puzzleCharacteristics": characteristics(c["text"]),
                "verificationStatus": "UNREVIEWED", "nearDuplicateIds": []}
        norm = normalize(c["text"])
        if e["recommendation"] != "SHORTLIST" or e["weightedScore"] < minimum:
            disposition = "NOT_SELECTED"
        elif not norm:
            disposition = "EMPTY_NORMALIZED_TEXT"
        elif (lang, norm) in seen:
            disposition = "EXACT_DUPLICATE"
            item["duplicateOf"] = seen[(lang, norm)]
        else:
            seen[(lang, norm)] = key
            # Compare only same-language, length-compatible strings.
            for other, other_norm in unique[lang]:
                if 2 * min(len(norm), len(other_norm)) / (len(norm) + len(other_norm)) < similarity:
                    continue
                matcher = SequenceMatcher(None, norm, other_norm, autojunk=False)
                if matcher.quick_ratio() >= similarity and matcher.ratio() >= similarity:
                    item["nearDuplicateIds"].append(other)
            unique[lang].append((key, norm))
            if author_cap is not None and counts[author_key] >= author_cap:
                disposition = "AUTHOR_CAP_RESERVE"
            else:
                disposition = "PRIORITY" if e["weightedScore"] >= priority else "STANDARD"
                counts[author_key] += 1
                queue.append(key)
        item["disposition"] = disposition
        audit.append(item)
    # A review order, not a difficulty rating or production schema.
    sources = defaultdict(list)
    for item in audit:
        if item["disposition"] in {"PRIORITY", "STANDARD"}:
            c = item["candidate"]
            sources[(item["language"], c.get("sourceUrl", ""), c["sourceTitle"])].append(c["id"])
    summary = {"candidates": len(audit), "queue": len(queue),
               "dispositions": dict(Counter(i["disposition"] for i in audit)),
               "queueByLanguage": dict(Counter(i["language"] for i in audit if i["disposition"] in {"PRIORITY", "STANDARD"})),
               "nearDuplicateFlagged": sum(bool(i["nearDuplicateIds"]) for i in audit)}
    return {"schemaVersion": 1, "rubricVersion": RUBRIC_VERSION, "model": data["model"],
            "status": "UNREVIEWED", "summary": summary,
            "settings": {"minimum": minimum, "priority": priority, "authorCap": author_cap, "similarity": similarity},
            "reviewQueue": queue, "sourceGroups": [{"language": k[0], "sourceUrl": k[1], "sourceTitle": k[2], "candidateIds": v}
                                                    for k, v in sorted(sources.items())],
            "audit": audit}


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--input", nargs="+", type=pathlib.Path, required=True)
    p.add_argument("--evaluations", type=pathlib.Path, required=True)
    p.add_argument("--output", type=pathlib.Path)
    p.add_argument("--minimum", type=float, default=75)
    p.add_argument("--priority", type=float, default=85)
    p.add_argument("--author-cap", type=int)
    p.add_argument("--similarity", type=float, default=.92)
    p.add_argument("--dry-run", action="store_true")
    a = p.parse_args()
    if not a.dry_run and (not a.output or a.output.exists()):
        p.error("Specify a new output filename")
    report = build(a.input, a.evaluations, a.minimum, a.priority, a.author_cap, a.similarity)
    print(json.dumps(report["summary"], indent=2))
    if not a.dry_run:
        with a.output.open("x", encoding="utf-8") as f:
            json.dump(report, f, ensure_ascii=False, indent=2)


if __name__ == "__main__":
    main()
