import hashlib
import importlib.util
import unittest
from pathlib import Path

spec = importlib.util.spec_from_file_location(
    "english_collector", Path(__file__).with_name("collect-quotation-candidates.py"))
collector = importlib.util.module_from_spec(spec)
spec.loader.exec_module(collector)


class EnglishCollectorTests(unittest.TestCase):
    def setUp(self):
        self.source = {"key": "fixture", "author": "Fixture", "title": "Fixture",
                       "sourceUrl": "https://example.invalid/", "year": 1900}
        self.strong = "Every person deserves the freedom to pursue truth and happiness."
        self.weak = "Then he walked into the room and looked at her beside the window."
        self.metadata = "Project Gutenberg provides this electronic book for readers everywhere."

    def body(self, *sentences):
        return ("*** START OF THE PROJECT GUTENBERG EBOOK FIXTURE ***\n\n"
                + "\n\n".join(sentences)
                + "\n\n*** END OF THE PROJECT GUTENBERG EBOOK FIXTURE ***")

    def test_extraction_and_preservation(self):
        records = list(collector.collect(self.body(self.weak, self.strong,
                               self.strong, self.metadata), self.source))
        self.assertEqual(len(records), 2)
        strong = records[1]
        self.assertEqual(strong["id"], "fixture-" + hashlib.sha256(
            self.strong.encode()).hexdigest()[:16])
        self.assertEqual(strong["context"], self.strong)
        self.assertEqual(strong["reviewStatus"], "pending")
        self.assertEqual(strong["publicationYear"], 1900)
        self.assertNotIn("originalLanguage", strong)
        selected, audit, metrics = collector.triage(records, 1)
        self.assertEqual(selected, [strong])
        self.assertEqual(collector.triage(reversed(records), 1)[0], selected)
        self.assertEqual(metrics["eligible"], 2)
        self.assertEqual({row["disposition"] for row in audit}, {"selected", "over_limit"})
        self.assertEqual(audit[0]["candidate"], strong)
        self.assertNotIn("originalLanguage", audit[0]["candidate"])

    def test_minimum_score_and_empty_pool(self):
        records = list(collector.collect(self.body(self.strong), self.source))
        selected, audit, _ = collector.triage(records, 150, 100)
        self.assertEqual(selected, [])
        self.assertEqual(audit[0]["disposition"], "below_threshold")
        self.assertEqual(collector.triage([], 150)[0], [])

    def test_missing_body_markers(self):
        with self.assertRaises(ValueError):
            list(collector.collect(self.strong, self.source))


if __name__ == "__main__":
    unittest.main()
