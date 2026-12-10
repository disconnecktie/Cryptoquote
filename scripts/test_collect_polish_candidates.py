import importlib.util
import unittest
from pathlib import Path

spec = importlib.util.spec_from_file_location("collector", Path(__file__).with_name("collect-polish-candidates.py"))
collector = importlib.util.module_from_spec(spec)
spec.loader.exec_module(collector)


class CollectorTests(unittest.TestCase):
    def setUp(self):
        self.source = {
            "id": "test", "author": "Fixture", "title": "Fixture",
            "edition": "Fixture", "sourceUrl": "https://example.invalid/",
            "rightsEvidence": "Test only", "originalLanguage": "pl",
            "publicationYear": 1900, "authorDeathYear": 1910, "textFile": "fixture.txt"
        }
        self.text = "Zażółć gęślą jaźń, Łódź, źródło i ścieżka."

    def test_eligibility(self):
        self.assertTrue(collector.eligible(self.text))
        for extra in (" Q", " V", " X", " é", " 😀"):
            self.assertFalse(collector.eligible(self.text + extra))

    def test_source_screening(self):
        collector.validate_source(self.source)
        for change in ({"publicationYear": 1931}, {"authorDeathYear": 1956}, {"originalLanguage": "en"}, {"rightsEvidence": ""}, {"textUrl": "https://example.invalid/file.txt"}):
            with self.assertRaises(ValueError):
                collector.validate_source({**self.source, **change})

    def test_unreviewed_deduplication_and_locations(self):
        text = self.text + "\n\n" + self.text + "\n\n" + self.text.replace(".", "?")
        records, count = collector.collect(self.source, text, "fixture-hash", 150)
        self.assertEqual(count, 1)
        self.assertEqual(records[0]["status"], "UNREVIEWED")
        self.assertEqual(records[0]["sourceLocation"], "Raw source lines 1-1 (unverified)")
        self.assertEqual(records[0]["sourceSha256"], "fixture-hash")
        self.assertNotIn("reuseBasis", records[0])

    def test_editorial_ranking_integration(self):
        strong = "Nie ma szczęścia bez wolności i prawdy."
        weak = "Potem powiedział coś do niej i wyszedł z pokoju."
        audit, stats = [], {}
        records, count = collector.collect(self.source, weak + "\n\n" + strong,
                                           "fixture-hash", 1, audit=audit, metrics=stats)
        self.assertEqual(count, 2)
        self.assertEqual(records[0]["text"], strong)
        self.assertEqual(records[0]["sourceLocation"], "Raw source lines 3-3 (unverified)")
        self.assertEqual(records[0]["status"], "UNREVIEWED")
        self.assertEqual(len(audit), 2)
        self.assertEqual(stats["eligible"], 2)

    def test_network_allowlist(self):
        collector.https_url("https://wolnelektury.pl/media/book/txt/example.txt", direct=True)
        for url in ("http://wolnelektury.pl/example.txt", "https://wolnelektury.pl.evil.invalid/example.txt", "https://wolnelektury.pl/example.html"):
            with self.assertRaises(ValueError):
                collector.https_url(url, direct=True)


if __name__ == "__main__":
    unittest.main()
