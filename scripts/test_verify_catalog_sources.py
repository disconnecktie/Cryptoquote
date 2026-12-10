import pathlib
import tempfile
import unittest

from verify_catalog_sources import paragraphs, verify_candidate, sha, retrieve, allowed, verify


class SourceVerificationTests(unittest.TestCase):
    def test_english_body_boundaries(self):
        text = ("Header quote.\n*** START OF THE PROJECT GUTENBERG EBOOK TEST ***\n\n"
                "A worthy thought.\nContinues here.\n\n*** END OF THE PROJECT GUTENBERG EBOOK TEST ***\nFooter quote.")
        blocks = list(paragraphs(text, "en"))
        self.assertEqual(blocks, [(4, 5, "A worthy thought. Continues here.")])
        self.assertEqual(verify_candidate({"id": "a", "text": "Header quote."}, blocks, "x", "en")["textStatus"], "NOT_FOUND")

    def test_polish_hash_and_location(self):
        text = "Żółć i prawda.\nDrugi wiersz.\n\nInny akapit."
        digest = sha(text.encode())
        c = {"id": "pl-a", "text": "Z\u0307ółć i prawda.", "sourceSha256": digest,
             "sourceLocation": "Raw source lines 1-2 (unverified)"}
        r = verify_candidate(c, list(paragraphs(text, "pl")), digest, "pl")
        self.assertEqual((r["textStatus"], r["sourceHashStatus"], r["recordedLocationStatus"]), ("MATCH", "MATCH", "MATCH"))
        self.assertEqual(r["attributionStatus"], "UNREVIEWED")
        r = verify_candidate(c, list(paragraphs("\n" + text, "pl")), "different", "pl")
        self.assertEqual((r["sourceHashStatus"], r["recordedLocationStatus"]), ("CHANGED", "MISMATCH"))

    def test_repeated_occurrences(self):
        r = verify_candidate({"id": "a", "text": "Truth."}, list(paragraphs("Truth. Truth.\n\nTruth.", "pl")), "x", "pl")
        self.assertEqual(r["occurrences"], 3)
        self.assertEqual(len(r["matches"]), 2)

    def test_cache_and_allowlist(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = pathlib.Path(tmp)
            with self.assertRaises(ValueError):
                retrieve({"ebook": 1}, "en", root, root)
            (root / "1.txt").write_bytes(b"cached")
            self.assertEqual(retrieve({"ebook": 1}, "en", root, root), (b"cached", "LOCAL_CACHE"))
        for url in ("http://www.gutenberg.org/x", "https://evil.example/x",
                    "https://www.gutenberg.org:8443/x", "https://user@www.gutenberg.org/x"):
            with self.assertRaises(ValueError):
                allowed(url, "en")

    def test_missing_source_preserves_candidate(self):
        c = {"id": "a", "text": "Truth.", "author": "A", "sourceTitle": "Book", "sourceUrl": "https://example.org"}
        catalog = {"status": "UNREVIEWED", "reviewQueue": ["a"],
                   "audit": [{"candidate": c, "language": "en", "disposition": "PRIORITY"}]}
        with tempfile.TemporaryDirectory() as tmp:
            root = pathlib.Path(tmp)
            report = verify(catalog, {}, root, root)
        self.assertEqual(report["summary"]["textStatuses"], {"SOURCE_ERROR": 1})
        self.assertEqual(report["results"][0]["editorialStatus"], "UNREVIEWED")


if __name__ == "__main__":
    unittest.main()
