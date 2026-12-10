import json
import pathlib
import tempfile
import unittest

from build_catalog_review import build, normalize, characteristics
from semantic_editorial import load_candidates, validate_evaluation, RUBRIC_VERSION


class CatalogReviewTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        root = pathlib.Path(temp.name)
        self.input = root / "input.json"
        self.output = root / "eval.json"
        self.records = [
            {"id": key, "text": text, "author": author, "sourceTitle": "Book",
             "sourceUrl": "https://example.org/book", "reviewStatus": "pending"}
            for key, text, author in [
                ("a", "Wisdom begins with a question.", "A"),
                ("b", "Wisdom begins with a question!", "B"),
                ("c", "Wisdom begins with the question.", "A"),
                ("d", "Kindness is a form of courage.", "A"),
                ("e", "A narrative sentence.", "C")]]
        self.input.write_text(json.dumps(self.records), encoding="utf-8")
        self.rows = []
        for c in load_candidates([self.input]):
            scores = dict.fromkeys(("standalone", "substance", "memorability", "puzzle", "readability"), 4)
            if c["id"] == "e":
                scores["substance"] = 1
            self.rows.append(validate_evaluation({"id": c["id"], "scores": scores,
                                                  "flags": [], "reason": "Fixture."}, c))
        self.write_evaluations()

    def write_evaluations(self):
        self.output.write_text(json.dumps({"rubricVersion": RUBRIC_VERSION, "status": "UNREVIEWED",
                                           "model": "fixture", "evaluations": self.rows}), encoding="utf-8")

    def test_join_preserves_originals(self):
        report = build([self.input], self.output)
        self.assertEqual(report["summary"]["candidates"], 5)
        self.assertEqual(report["summary"]["queue"], 3)
        self.assertEqual(report["reviewQueue"], ["a", "c", "d"])
        self.assertEqual(report["audit"][0]["candidate"], self.records[0])
        self.assertTrue(all(i["verificationStatus"] == "UNREVIEWED" for i in report["audit"]))
        self.assertEqual(report["sourceGroups"][0]["candidateIds"], ["a", "c", "d"])

    def test_exact_and_near_duplicates(self):
        report = build([self.input], self.output)
        rows = {i["candidate"]["id"]: i for i in report["audit"]}
        self.assertEqual(rows["b"]["duplicateOf"], "a")
        self.assertEqual(rows["b"]["disposition"], "EXACT_DUPLICATE")
        self.assertIn("a", rows["c"]["nearDuplicateIds"])
        self.assertEqual(rows["c"]["disposition"], "PRIORITY")

    def test_author_cap_retains_reserves(self):
        report = build([self.input], self.output, author_cap=1)
        self.assertEqual(report["reviewQueue"], ["a"])
        self.assertEqual(report["summary"]["dispositions"]["AUTHOR_CAP_RESERVE"], 2)
        self.assertEqual(len(report["audit"]), 5)

    def test_invalid_fingerprint_and_missing_coverage(self):
        self.rows[0]["fingerprint"] = "bad"
        self.write_evaluations()
        with self.assertRaises(ValueError):
            build([self.input], self.output)
        self.rows.pop(0)
        self.write_evaluations()
        with self.assertRaises(ValueError):
            build([self.input], self.output)

    def test_unicode_characteristics(self):
        self.assertEqual(normalize("Żółć!"), normalize("Z\u0307ółć"))
        self.assertNotEqual(normalize("Żółć"), normalize("Zolc"))
        self.assertEqual(characteristics("A a!")["letters"], 2)
        self.assertEqual(characteristics("A a!")["repeatedWords"], 1)


if __name__ == "__main__":
    unittest.main()
