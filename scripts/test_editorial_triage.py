import unittest
from editorial_triage import assess, rank_candidates


class TriageTests(unittest.TestCase):
    def test_bilingual(self):
        self.assertGreater(assess("Nie ma szczęścia bez wolności i prawdy.", "pl")["score"],
                           assess("Potem powiedział coś do niej…", "pl")["score"])
        self.assertGreater(assess("Truth and courage are essential to freedom.", "en")["score"],
                           assess("Then he said something to her…", "en")["score"])

    def test_dialogue(self):
        self.assertIsNone(assess("— Nie ma szczęścia bez wolności i prawdy.", "pl")["exclusion"])

    def test_boilerplate(self):
        self.assertEqual(assess("Fundacja Wolne Lektury udostępnia tekst.", "pl")["exclusion"], "boilerplate")
        self.assertEqual(assess("Project Gutenberg provides this ebook.", "en")["exclusion"], "boilerplate")
        self.assertEqual(assess("Rozdział III", "pl")["exclusion"], "heading")

    def test_rank_before_limit_and_preserve(self):
        records = [
            {"id": "a", "text": "Potem powiedział coś do niej…", "originalLanguage": "pl", "status": "UNREVIEWED"},
            {"id": "b", "text": "Nie ma szczęścia bez wolności i prawdy.", "originalLanguage": "pl",
             "status": "UNREVIEWED", "sourceSha256": "fixture"},
            {"id": "c", "text": "Fundacja Wolne Lektury udostępnia tekst.", "originalLanguage": "pl", "status": "UNREVIEWED"},
        ]
        selected, audit, metrics = rank_candidates(records, 1)
        self.assertEqual(selected, [records[1]])
        self.assertEqual(selected, rank_candidates(reversed(records), 1)[0])
        self.assertEqual(metrics["eligible"], 3)
        self.assertEqual({r["disposition"] for r in audit}, {"selected", "over_limit", "excluded"})
        self.assertEqual(rank_candidates(records, 3, min_score=100)[0], [])
        self.assertEqual(records[1]["status"], "UNREVIEWED")


if __name__ == "__main__":
    unittest.main()
