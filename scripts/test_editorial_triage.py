import unittest
from editorial_triage import assess, rank_candidates


class TriageTests(unittest.TestCase):
    def test_bilingual(self):
        self.assertGreater(assess("Nie ma szczęścia bez wolności i prawdy.", "pl")["score"],
                           assess("Potem powiedział coś do niej…", "pl")["score"])
        self.assertGreater(assess("Truth and courage are essential to freedom.", "en")["score"],
                           assess("Then he said something to her…", "en")["score"])

    def test_polish_narrative_regressions(self):
        # Actual excerpts from the pilot audit; labels are editorial hypotheses.
        weak = [
            "Obok niego stał jakiś człowiek w wypłowiałej kapocie z rudawym zarostem.",
            "Młody człowiek umilkł, a że byli w Ogrodzie Botanicznym, więc zdjął kapelusz.",
            "Gdyby zaś ten człowiek zginął, wszystkie moje rachuby na nic.",
            "Ubogi człowiek dotknąwszy pieniędzy zaczął się trząść.",
        ]
        strong = "Nie ma szczęścia bez wolności i prawdy."
        for sentence in weak:
            with self.subTest(sentence=sentence):
                hints = assess(sentence, "pl")
                self.assertLess(hints["score"], assess(strong, "pl")["score"])
                self.assertNotIn("reflective_vocabulary", hints["flags"])

    def test_unbalanced_punctuation(self):
        for sentence in ('„Prawda jest ważna.', 'Truth matters (always.', '"Truth matters.'):
            language = "pl" if sentence.startswith("„") else "en"
            self.assertIn("possible_unbalanced_punctuation", assess(sentence, language)["flags"])
        for sentence, language in [('„Prawda jest ważna.”', "pl"), ('“Truth matters.”', "en")]:
            self.assertNotIn("possible_unbalanced_punctuation", assess(sentence, language)["flags"])

    def test_dialogue(self):
        self.assertIsNone(assess("— Nie ma szczęścia bez wolności i prawdy.", "pl")["exclusion"])

    def test_observed_wolne_lektury_boilerplate(self):
        sentence = "Utwór opracowany został w ramach projektu Wolne Lektury przez fundację Wolne Lektury."
        self.assertEqual(assess(sentence, "pl")["exclusion"], "boilerplate")

    def test_publisher_metadata(self):
        for sentence in ("Wydawca: Fundacja Nowoczesna Polska", "Wydawca : Fundacja Nowoczesna Polska"):
            self.assertEqual(assess(sentence, "pl")["exclusion"], "boilerplate")
        self.assertIsNone(assess("Wydawca powinien szanować prawdę.", "pl")["exclusion"])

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
