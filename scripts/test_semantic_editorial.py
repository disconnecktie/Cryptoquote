import json
import pathlib
import tempfile
import unittest

from semantic_editorial import load_candidates, prepare, validate_evaluation, WEIGHTS
from run_semantic_editorial import open_checkpoint, run, validate_batch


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
