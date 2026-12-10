#!/usr/bin/env python3
"""Execute prepared editorial batches against an explicitly configured API."""
import argparse
import concurrent.futures
import json
import os
import pathlib
import sqlite3
import urllib.request
import urllib.error
from semantic_editorial import RUBRIC_VERSION, INSTRUCTIONS, digest, read_jsonl, validate_evaluation

URL = "https://api.openai.com/v1/chat/completions"


class ResponseValidationError(ValueError):
    def __init__(self, message, usage):
        super().__init__(message)
        self.usage = usage


def evaluate(batch, model, key, max_tokens):
    body = {"model": model, "messages": [
        {"role": "system", "content": INSTRUCTIONS + '\nReturn JSON object {"evaluations":[{"id":"...","scores":{"standalone":0,"substance":0,"memorability":0,"puzzle":0,"readability":0},"flags":[],"reason":"..."}]}'},
        {"role": "user", "content": json.dumps(batch["candidates"], ensure_ascii=False)}
    ], "response_format": {"type": "json_object"}, "max_completion_tokens": max_tokens}
    request = urllib.request.Request(URL, data=json.dumps(body).encode(), headers={
        "Authorization": "Bearer " + key, "Content-Type": "application/json"})
    with urllib.request.urlopen(request, timeout=180) as response:
        data = json.load(response)
    usage = data["usage"]
    try:
        if data["choices"][0]["finish_reason"] != "stop":
            raise ValueError("Incomplete model response")
        rows = json.loads(data["choices"][0]["message"]["content"])["evaluations"]
        return validate_batch(batch, rows), usage
    except (ValueError, KeyError, TypeError, IndexError) as exc:
        # Do not log model-supplied strings or raw responses.
        message = str(exc) if type(exc) is ValueError else type(exc).__name__
        raise ResponseValidationError(message, usage) from exc


def validate_batch(batch, rows):
    candidates = {c["id"]: c for c in batch["candidates"]}
    if not isinstance(rows, list) or len(rows) != len(candidates):
        raise ValueError("Incomplete evaluation batch")
    seen = set()
    result = []
    for row in rows:
        key = row["id"]
        if key in seen or key not in candidates:
            raise ValueError("Duplicate or unexpected evaluation ID")
        seen.add(key)
        try:
            result.append(validate_evaluation(row, candidates[key]))
        except ValueError as exc:
            raise ValueError("Candidate " + key + ": " + str(exc)) from exc
    return result


def open_checkpoint(path):
    db = sqlite3.connect(path)
    db.execute("""CREATE TABLE IF NOT EXISTS batches (
        batch_id TEXT, model TEXT, state TEXT NOT NULL, result TEXT,
        usage TEXT, PRIMARY KEY(batch_id, model))""")
    db.execute("""CREATE TABLE IF NOT EXISTS failures (
        attempt_id INTEGER PRIMARY KEY, batch_id TEXT, model TEXT,
        error TEXT NOT NULL, usage TEXT)""")
    db.commit()
    return db


def run(batches, db, model, key, max_requests, workers, max_tokens, evaluator=evaluate,
        *, skip_unresolved=False, retry_ids=(), continue_validation_errors=False):
    pending = []
    retry_ids = set(retry_ids)
    known_retries = set()
    for batch in batches:
        if batch["rubricVersion"] != RUBRIC_VERSION or batch["batchId"] != digest([RUBRIC_VERSION, batch["candidates"]]):
            raise ValueError("Invalid batch fingerprint or rubric version")
        state = db.execute("SELECT state FROM batches WHERE batch_id=? AND model=?",
                           (batch["batchId"], model)).fetchone()
        if state is None:
            pending.append(batch)
        elif state[0] != "complete":
            if batch["batchId"] in retry_ids:
                pending.append(batch)
                known_retries.add(batch["batchId"])
            elif not skip_unresolved:
                raise ValueError("Unresolved prior attempt: " + batch["batchId"])
    if known_retries != retry_ids:
        raise ValueError("Retry IDs must refer to unresolved batches for this model")
    pending = pending[:max_requests]
    failures = 0
    with concurrent.futures.ThreadPoolExecutor(max_workers=workers) as pool:
        for offset in range(0, len(pending), workers):
            chunk = pending[offset:offset + workers]
            fatal = False
            for batch in chunk:
                if batch["batchId"] in known_retries:
                    # Keep prior failure records; this is an explicitly authorized new request.
                    db.execute("UPDATE batches SET state='attempted' WHERE batch_id=? AND model=? AND state!='complete'",
                               (batch["batchId"], model))
                else:
                    db.execute("INSERT INTO batches VALUES (?, ?, 'attempted', NULL, NULL)",
                               (batch["batchId"], model))
            db.commit()
            futures = {pool.submit(evaluator, b, model, key, max_tokens): b for b in chunk}
            for future in concurrent.futures.as_completed(futures):
                batch = futures[future]
                try:
                    rows, usage = future.result()
                    db.execute("UPDATE batches SET state='complete', result=?, usage=? WHERE batch_id=? AND model=?",
                               (json.dumps(rows, ensure_ascii=False), json.dumps(usage), batch["batchId"], model))
                    db.commit()
                    print("Completed", batch["batchId"], flush=True)
                except Exception as exc:
                    failures += 1
                    if isinstance(exc, ResponseValidationError):
                        message = str(exc)
                        usage = json.dumps(exc.usage)
                    elif isinstance(exc, urllib.error.HTTPError):
                        message = "HTTP " + str(exc.code)
                        usage = None
                    else:
                        message = type(exc).__name__
                        usage = None
                    db.execute("INSERT INTO failures(batch_id, model, error, usage) VALUES (?, ?, ?, ?)",
                               (batch["batchId"], model, message, usage))
                    db.commit()
                    print("Unresolved attempt", batch["batchId"], message, flush=True)
                    if not (continue_validation_errors and isinstance(exc, ResponseValidationError)):
                        fatal = True
            if fatal:
                break
    return failures


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--batches", type=pathlib.Path, required=True)
    p.add_argument("--checkpoint", type=pathlib.Path, required=True)
    p.add_argument("--model", required=True)
    p.add_argument("--max-requests", type=int, required=True, help="Maximum new paid requests this invocation")
    p.add_argument("--workers", type=int, default=2)
    p.add_argument("--max-completion-tokens", type=int, default=4000)
    p.add_argument("--execute", action="store_true")
    p.add_argument("--skip-unresolved", action="store_true", help="Leave previously attempted batches untouched")
    p.add_argument("--retry-batch", action="append", default=[], help="Explicitly authorize another paid attempt for this unresolved batch ID")
    p.add_argument("--continue-validation-errors", action="store_true", help="Continue after invalid model responses, not transport or HTTP errors")
    p.add_argument("--export", type=pathlib.Path)
    a = p.parse_args()
    if not 1 <= a.workers <= 8 or a.max_requests < 0 or a.max_completion_tokens < 1:
        p.error("Invalid request limits")
    batches = list(read_jsonl(a.batches))
    ids = [b["batchId"] for b in batches]
    if len(set(ids)) != len(ids):
        p.error("Duplicate batch IDs")
    candidate_ids = [c["id"] for b in batches for c in b["candidates"]]
    if len(set(candidate_ids)) != len(candidate_ids):
        p.error("Duplicate candidate IDs")
    if not a.execute:
        print(json.dumps({"batches": len(batches), "candidateCount": len(candidate_ids),
                          "maximumNewRequests": a.max_requests, "networkCalls": 0}))
        return
    if a.export and a.export.exists():
        p.error("Export already exists; use a new filename")
    key = os.environ.get("OPENAI_API_KEY")
    if not key and a.max_requests:
        p.error("OPENAI_API_KEY required")
    db = open_checkpoint(a.checkpoint)
    try:
        failures = run(batches, db, a.model, key, a.max_requests, a.workers, a.max_completion_tokens,
                       skip_unresolved=a.skip_unresolved, retry_ids=a.retry_batch,
                       continue_validation_errors=a.continue_validation_errors)
        results, usages = [], []
        for batch in batches:
            row = db.execute("SELECT result, usage FROM batches WHERE batch_id=? AND model=? AND state='complete'",
                             (batch["batchId"], a.model)).fetchone()
            if row:
                results.extend(json.loads(row[0]))
                usages.append(json.loads(row[1]))
        unresolved = [b["batchId"] for b in batches if db.execute(
            "SELECT 1 FROM batches WHERE batch_id=? AND model=? AND state!='complete'",
            (b["batchId"], a.model)).fetchone()]
        failed_usage = [json.loads(row[0]) for b in batches for row in db.execute(
            "SELECT usage FROM failures WHERE batch_id=? AND model=? AND usage IS NOT NULL",
            (b["batchId"], a.model))]
        print(json.dumps({"completedCandidates": len(results), "totalCandidates": len(candidate_ids),
                          "promptTokens": sum(u["prompt_tokens"] for u in usages),
                          "completionTokens": sum(u["completion_tokens"] for u in usages),
                          "knownFailedPromptTokens": sum(u["prompt_tokens"] for u in failed_usage),
                          "knownFailedCompletionTokens": sum(u["completion_tokens"] for u in failed_usage),
                          "unresolvedBatchIds": unresolved,
                          "failuresThisRun": failures}))
        if a.export:
            with a.export.open("x", encoding="utf-8") as handle:
                json.dump({"model": a.model, "rubricVersion": RUBRIC_VERSION, "status": "UNREVIEWED",
                           "evaluations": results}, handle, ensure_ascii=False, indent=2)
        if failures or unresolved:
            raise SystemExit(1)
    finally:
        db.close()


if __name__ == "__main__":
    main()
