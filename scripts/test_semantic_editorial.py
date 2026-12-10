import json
import pathlib
import tempfile
import unittest

from semantic_editorial import load_candidates, prepare, validate_evaluation, WEIGHTS, balanced_sample
from run_semantic_editorial import open_checkpoint, run, validate_batch, ResponseValidationError


class SemanticTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = pathlib.Path(self.tmp.name)
        en = {"id": "en1", "text": "Truth matters.", "author": "A",
              "sourceTitle": "Book", "reviewStatus": "pending", "context": "Truth matters."}
        pl = {"id": "pl1", "text": "Prawda ma znaczenie.", "author": "B",
              "sourceTitle": "Book", "status": "UNREVIEWED", "originalLanguage": "pl"}
        paths = [self.root / "en.json", self.root / "pl.json"]
        paths[0].write_text(json.dumps([en]), encoding="utf-8")
        paths[1].write_text(json.dumps({"candidates": [pl]}), encoding="utf-8")
        self.candidates = load_candidates(paths)
        self.assertEqual({c["language"] for c in self.candidates}, {"en", "pl"})
        self.batches = list(prepare(self.candidates, 1))

    def row(self, candidate):
        return {"id": candidate["id"], "scores": dict.fromkeys(WEIGHTS, 4),
                "flags": [], "reason": "Standalone thought."}

    def test_stable_batches(self):
        self.assertEqual(self.batches, list(prepare(self.candidates, 1)))
        with self.assertRaises(ValueError):
            list(prepare(self.candidates, 0))

    def test_validation_and_recommendation(self):
        c = self.candidates[0]
        row = self.row(c)
        result = validate_evaluation(row, c)
        self.assertEqual(result["weightedScore"], 100)
        self.assertEqual(result["recommendation"], "SHORTLIST")
        self.assertEqual(result["status"], "UNREVIEWED")
        row["flags"] = ["attribution_uncertain"]
        self.assertEqual(validate_evaluation(row, c)["recommendation"], "BORDERLINE")
        row["flags"] = ["editorial_material"]
        self.assertEqual(validate_evaluation(row, c)["recommendation"], "REJECT")
        row["scores"]["standalone"] = True
        with self.assertRaises(ValueError):
            validate_evaluation(row, c)

    def test_v2_rejects_fragments_and_weak_substance(self):
        c = self.candidates[0]
        row = self.row(c)
        row["scores"]["substance"] = 2
        self.assertEqual(validate_evaluation(row, c)["recommendation"], "BORDERLINE")
        row["scores"]["substance"] = 4
        row["scores"]["memorability"] = 2
        self.assertEqual(validate_evaluation(row, c)["recommendation"], "BORDERLINE")
        row["flags"] = ["fragment"]
        self.assertEqual(validate_evaluation(row, c)["recommendation"], "REJECT")
        row["flags"] = ["possible_duplicate"]
        with self.assertRaises(ValueError):
            validate_evaluation(row, c)

    def test_balanced_sample(self):
        candidates = [{**c, "id": c["id"] + str(i)}
                      for c in self.candidates for i in range(5)]
        sample = balanced_sample(candidates, 2)
        self.assertEqual(len(sample), 4)
        self.assertEqual(sum(c["language"] == "en" for c in sample), 2)
        self.assertEqual(sample, balanced_sample(list(reversed(candidates)), 2))

    def test_missing_or_wrong_id(self):
        batch = self.batches[0]
        with self.assertRaises(ValueError):
            validate_batch(batch, [])
        row = self.row(self.candidates[1])
        with self.assertRaises(ValueError):
            validate_batch(batch, [row])

    def test_resume_and_request_cap(self):
        db = open_checkpoint(self.root / "test.sqlite")
        self.addCleanup(db.close)
        calls = []
        def fake(batch, model, key, max_tokens):
            calls.append(batch["batchId"])
            return validate_batch(batch, [self.row(c) for c in batch["candidates"]]), {"prompt_tokens": 1, "completion_tokens": 1}
        for _ in range(3):
            self.assertEqual(run(self.batches, db, "fixture", "", 1, 1, 100, fake), 0)
        self.assertEqual(len(calls), 2)

    def test_skip_and_explicit_retry(self):
        db = open_checkpoint(self.root / "test.sqlite")
        self.addCleanup(db.close)
        failed = self.batches[0]["batchId"]
        calls = []
        def fake(batch, model, key, max_tokens):
            calls.append(batch["batchId"])
            if len(calls) == 1:
                raise ResponseValidationError("Invalid score dimensions",
                                              {"prompt_tokens": 2, "completion_tokens": 3})
            return validate_batch(batch, [self.row(c) for c in batch["candidates"]]), {"prompt_tokens": 1, "completion_tokens": 1}
        self.assertEqual(run(self.batches, db, "fixture", "", 2, 1, 100, fake,
                             continue_validation_errors=True), 1)
        self.assertEqual(len(calls), 2)
        self.assertEqual(run(self.batches, db, "fixture", "", 2, 1, 100, fake,
                             skip_unresolved=True), 0)
        self.assertEqual(len(calls), 2)
        self.assertEqual(run(self.batches, db, "fixture", "", 1, 1, 100, fake,
                             retry_ids=[failed]), 0)
        self.assertEqual(calls.count(failed), 2)
        self.assertEqual(db.execute("SELECT COUNT(*) FROM failures").fetchone()[0], 1)
        self.assertEqual(db.execute("SELECT COUNT(*) FROM batches WHERE state='complete'").fetchone()[0], 2)
        with self.assertRaises(ValueError):
            run(self.batches, db, "fixture", "", 1, 1, 100, fake, retry_ids=[failed])

    def test_transport_failure_still_stops(self):
        db = open_checkpoint(self.root / "test.sqlite")
        self.addCleanup(db.close)
        calls = []
        def fail(batch, *args):
            calls.append(batch["batchId"])
            raise RuntimeError("fixture")
        self.assertEqual(run(self.batches, db, "fixture", "", 2, 1, 100, fail,
                             continue_validation_errors=True), 1)
        self.assertEqual(len(calls), 1)

    def test_failed_attempt_not_silently_retried(self):
        db = open_checkpoint(self.root / "test.sqlite")
        self.addCleanup(db.close)
        def fail(*args):
            raise RuntimeError("fixture")
        self.assertEqual(run(self.batches, db, "fixture", "", 1, 1, 100, fail), 1)
        with self.assertRaises(ValueError):
            run(self.batches, db, "fixture", "", 1, 1, 100, fail)


if __name__ == "__main__":
    unittest.main()
