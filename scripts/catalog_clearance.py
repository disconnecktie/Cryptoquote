#!/usr/bin/env python3
"""Prepare review evidence and validate explicit clearance decisions; never infer approval."""
import argparse
import hashlib
import json
import pathlib
import re
import unicodedata
from collections import Counter

from semantic_editorial import digest, validate_evaluation


def read(path):
    return json.loads(path.read_text(encoding="utf-8-sig"))


def norm(text):
    return unicodedata.normalize("NFC", " ".join(text.split()))


def flags_for(c, evidence, metadata, duplicate):
    flags = set()
    text = c["text"]
    contexts = [m["paragraph"] for m in evidence["matches"]]
    title = c["sourceTitle"].casefold()
    if any(word in title for word in ("translation", "adaptation")):
        flags.add("TRANSLATED_OR_ADAPTED_SOURCE")
    if any(word in title for word in ("pride and prejudice", "lalka", "przedwiośnie", "płomienie", "pan tadeusz")):
        flags.add("FICTION_OR_VERSE")
    if evidence["occurrences"] != 1:
        flags.add("MULTIPLE_OCCURRENCES")
    if evidence["sourceHashStatus"] == "CHANGED" or evidence["recordedLocationStatus"] == "MISMATCH":
        flags.add("SOURCE_DRIFT")
    if duplicate:
        flags.add("NEAR_DUPLICATE")
    if re.search(r'["“”„«»]|^[—–-]\s', text):
        flags.add("QUOTATION_OR_DIALOGUE_MARKS")
    if any(re.search(r'\b(?:said|says|replied|answered|wrote|writes|quoted|translator|editor|preface|introduction|powiedział\w*|rzekł\w*|odparł\w*|przypis\w*|tłumacz\w*|redakcj\w*)\b', p, re.I) for p in contexts):
        flags.add("CONTEXT_ATTRIBUTION_CUE")
    return sorted(flags)


def prepare(catalog_path, verification_path):
    raw = catalog_path.read_bytes()
    catalog = json.loads(raw.decode("utf-8-sig"))
    report = read(verification_path)
    if catalog["status"] != "UNREVIEWED" or report["status"] != "UNREVIEWED":
        raise ValueError("Expected unreviewed inputs")
    if report["catalogSha256"] != hashlib.sha256(raw).hexdigest():
        raise ValueError("Verification belongs to a different catalog")
    audit = {i["candidate"]["id"]: i for i in catalog["audit"]}
    evidence = {i["id"]: i for i in report["results"]}
    queue = catalog["reviewQueue"]
    if len(audit) != len(catalog["audit"]) or len(evidence) != len(report["results"]) or len(set(queue)) != len(queue):
        raise ValueError("Duplicate IDs")
    if set(queue) != set(evidence) or set(queue) != {k for k,i in audit.items() if i["disposition"] in {"PRIORITY","STANDARD"}}:
        raise ValueError("Incomplete or inconsistent review coverage")
    sources = {}
    for source in report["sources"]:
        key = (source["language"], source["sourceUrl"], source["sourceTitle"])
        if key in sources:
            raise ValueError("Duplicate source")
        if source["status"] != "READ" or not re.fullmatch(r"[0-9a-f]{64}", source.get("sourceSha256","")):
            raise ValueError("Source not verified: " + str(key))
        source_id = digest(list(key))
        sources[key] = {"sourceId": source_id, "evidenceFingerprint": digest(source),
                        "source": source, "reuseStatus": "UNREVIEWED"}
    entries = []
    duplicates = {k for i in audit.values() if i.get("nearDuplicateIds")
                  for k in [i["candidate"]["id"], *i["nearDuplicateIds"]]}
    for key in queue:
        i = audit[key]
        c = i["candidate"]
        e = evidence[key]
        source = sources[(i["language"], c["sourceUrl"], c["sourceTitle"])]
        if e["textStatus"] != "MATCH" or not e["matches"] or not all(norm(c["text"]) in norm(m["paragraph"]) for m in e["matches"]):
            raise ValueError("Missing text evidence: " + key)
        if any(e.get(k) != "UNREVIEWED" for k in ("attributionStatus","reuseStatus","editorialStatus")):
            raise ValueError("Unexpected verification status")
        evaluation = i["evaluation"]
        semantic = {"id": key, "language": i["language"], "text": c["text"],
                    "author": c["author"], "sourceTitle": c["sourceTitle"],
                    "context": c.get("context", "")}
        semantic["fingerprint"] = digest(semantic)
        checked = validate_evaluation({k: evaluation[k] for k in ("id","scores","flags","reason")}, semantic)
        if checked != evaluation or checked["recommendation"] != "SHORTLIST":
            raise ValueError("Invalid semantic evaluation: " + key)
        if source["source"]["manifestMetadata"]["author"] != c["author"]:
            raise ValueError("Source author metadata mismatch: " + key)
        expected_hash = c.get("sourceSha256")
        expected_status = "NOT_RECORDED" if not expected_hash else "MATCH" if expected_hash == source["source"]["sourceSha256"] else "CHANGED"
        if e["sourceHashStatus"] != expected_status:
            raise ValueError("Inconsistent source hash status: " + key)
        item = {"id": key, "sourceId": source["sourceId"], "candidate": c,
                "evaluation": i["evaluation"], "language": i["language"], "evidence": e,
                "disposition": i["disposition"],
                "riskFlags": flags_for(c,e,source["source"]["manifestMetadata"],key in duplicates)}
        item["evidenceFingerprint"] = digest(item)
        entries.append(item)
    source_counts = Counter(i["sourceId"] for i in entries)
    for s in sources.values():
        if source_counts[s["sourceId"]] != s["source"]["candidateCount"]:
            raise ValueError("Source count mismatch")
    return {"schemaVersion": 1, "status": "UNREVIEWED",
            "catalogSha256": report["catalogSha256"],
            "verificationSha256": hashlib.sha256(verification_path.read_bytes()).hexdigest(),
            "summary": {"sources": len(sources), "candidates": len(entries),
                        "flagged": sum(bool(i["riskFlags"]) for i in entries),
                        "unflagged": sum(not i["riskFlags"] for i in entries),
                        "flaggedByLanguage": dict(Counter(i["language"] for i in entries if i["riskFlags"])),
                        "riskFlags": dict(Counter(f for i in entries for f in i["riskFlags"]))},
            "sources": list(sources.values()), "candidates": entries}


def decisions_by_id(rows, expected, field):
    result = {}
    for row in rows:
        key = row[field]
        if key in result or key not in expected:
            raise ValueError("Duplicate or unknown decision ID: " + key)
        if row["evidenceFingerprint"] != expected[key]["evidenceFingerprint"]:
            raise ValueError("Stale evidence decision: " + key)
        if not isinstance(row.get("reviewer"), str) or not row["reviewer"].strip():
            raise ValueError("Reviewer required")
        if not isinstance(row.get("reason"), str) or not row["reason"].strip():
            raise ValueError("Decision rationale required")
        result[key] = row
    return result


def apply(packet, decisions):
    if packet["schemaVersion"] != 1 or decisions["schemaVersion"] != 1 or packet["status"] != "UNREVIEWED" or decisions["packetFingerprint"] != digest(packet):
        raise ValueError("Decision file does not match review packet")
    sources = {s["sourceId"]: s for s in packet["sources"]}
    entries = {i["id"]: i for i in packet["candidates"]}
    if len(sources) != len(packet["sources"]) or len(entries) != len(packet["candidates"]):
        raise ValueError("Duplicate packet IDs")
    for s in sources.values():
        if s["evidenceFingerprint"] != digest(s["source"]):
            raise ValueError("Invalid source evidence fingerprint")
    for i in entries.values():
        if i["sourceId"] not in sources or i["evidenceFingerprint"] != digest({k:v for k,v in i.items() if k != "evidenceFingerprint"}):
            raise ValueError("Invalid candidate evidence fingerprint")
    sd = decisions_by_id(decisions["sources"], sources, "sourceId")
    cd = decisions_by_id(decisions["candidates"], entries, "id")
    for s in sd.values():
        if s["reuseDecision"] not in {"APPROVE", "HOLD", "REJECT"}:
            raise ValueError("Invalid reuse decision")
        if s["reuseDecision"] == "APPROVE":
            for field in ("edition", "translatorOrAdapter", "jurisdiction", "rightsBasis"):
                if not isinstance(s.get(field), str) or not s[field].strip():
                    raise ValueError("Source clearance requires " + field)
            if not isinstance(s.get("evidenceUrls"), list) or not s["evidenceUrls"] or not all(isinstance(u,str) and u.startswith("https://") for u in s["evidenceUrls"]):
                raise ValueError("Source clearance requires evidence URLs")
    for d in cd.values():
        for field in ("attributionDecision","editorialDecision"):
            if d[field] not in {"APPROVE","HOLD","REJECT"}:
                raise ValueError("Invalid quotation decision")
        if d["attributionDecision"] == "APPROVE" and (not isinstance(d.get("displayAttribution"),str) or not d["displayAttribution"].strip()):
            raise ValueError("Approved attribution requires display credit")
    results = []
    for key,i in entries.items():
        s, d = sd.get(i["sourceId"],{}), cd.get(key,{})
        gates = [s.get("reuseDecision"),d.get("attributionDecision"),d.get("editorialDecision")]
        state = "REJECTED" if "REJECT" in gates else "CLEARED" if gates == ["APPROVE"]*3 else "HOLD" if "HOLD" in gates else "UNREVIEWED"
        if state == "CLEARED" and "SOURCE_DRIFT" in i["riskFlags"]:
            state = "HOLD"
        results.append({"id":key,"status":state,"sourceDecision":s or None,"candidateDecision":d or None,
                        "evidenceFingerprint":i["evidenceFingerprint"]})
    return {"schemaVersion":1,"packetFingerprint":digest(packet),
            "summary":dict(Counter(r["status"] for r in results)), "results":results}


def write(path, value):
    with path.open("x",encoding="utf-8") as f:
        json.dump(value,f,ensure_ascii=False,indent=2)


def main():
    p = argparse.ArgumentParser(description=__doc__)
    sub = p.add_subparsers(dest="action",required=True)
    prep = sub.add_parser("prepare")
    for name in ("catalog","verification","output","decisions-template"):
        prep.add_argument("--"+name,type=pathlib.Path,required=True)
    check = sub.add_parser("apply")
    for name in ("packet","decisions","output"):
        check.add_argument("--"+name,type=pathlib.Path,required=True)
    a = p.parse_args()
    if a.action == "prepare":
        if a.output.resolve() == a.decisions_template.resolve() or a.output.exists() or a.decisions_template.exists():
            p.error("Specify distinct new output paths")
        packet = prepare(a.catalog,a.verification)
        write(a.output,packet)
        write(a.decisions_template,{"schemaVersion":1,"packetFingerprint":digest(packet),"sources":[],"candidates":[]})
        print(json.dumps(packet["summary"],indent=2))
    else:
        result = apply(read(a.packet),read(a.decisions))
        write(a.output,result)
        print(json.dumps(result["summary"],indent=2))


if __name__ == "__main__":
    main()
