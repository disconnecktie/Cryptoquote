import unittest
import tempfile
import pathlib
import json
import hashlib

from catalog_clearance import prepare, apply, flags_for
from semantic_editorial import digest, validate_evaluation


class ClearanceTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        root = pathlib.Path(tmp.name)
        self.catalog = root / "catalog.json"
        self.report = root / "report.json"
        c = {"id":"a","text":"Wisdom requires patience.","author":"A","sourceTitle":"Book","sourceUrl":"https://example.org/book","reviewStatus":"pending"}
        semantic = {"id":"a","language":"en","text":c["text"],"author":"A","sourceTitle":"Book","context":""}
        semantic["fingerprint"] = digest(semantic)
        evaluation = validate_evaluation({"id":"a","scores":dict.fromkeys(("standalone","substance","memorability","puzzle","readability"),4),"flags":[],"reason":"Fixture."},semantic)
        self.catalog.write_text(json.dumps({"status":"UNREVIEWED","reviewQueue":["a"],"audit":[{"candidate":c,"language":"en","evaluation":evaluation,"disposition":"PRIORITY","nearDuplicateIds":[]}]}),encoding="utf-8")
        self.evidence = {"id":"a","textStatus":"MATCH","occurrences":1,"sourceHashStatus":"NOT_RECORDED","recordedLocationStatus":"NOT_RECORDED","matches":[{"firstLine":1,"lastLine":1,"paragraph":c["text"]}],"attributionStatus":"UNREVIEWED","reuseStatus":"UNREVIEWED","editorialStatus":"UNREVIEWED"}
        self.raw_report = {"status":"UNREVIEWED","catalogSha256":hashlib.sha256(self.catalog.read_bytes()).hexdigest(),"sources":[{"language":"en","sourceTitle":"Book","sourceUrl":c["sourceUrl"],"sourceSha256":"a"*64,"status":"READ","candidateCount":1,"manifestMetadata":{"author":"A"}}],"results":[self.evidence]}
        self.write_report()
        self.packet = prepare(self.catalog,self.report)
        s = self.packet["sources"][0]
        i = self.packet["candidates"][0]
        self.source_decision = {"sourceId":s["sourceId"],"evidenceFingerprint":s["evidenceFingerprint"],"reviewer":"Fixture reviewer","reason":"Fixture review","reuseDecision":"APPROVE","edition":"Historical edition","translatorOrAdapter":"None","jurisdiction":"US","rightsBasis":"Fixture only","evidenceUrls":["https://example.org/book"]}
        self.candidate_decision = {"id":"a","evidenceFingerprint":i["evidenceFingerprint"],"reviewer":"Fixture reviewer","reason":"Fixture review","attributionDecision":"APPROVE","editorialDecision":"APPROVE","displayAttribution":"A"}

    def write_report(self):
        self.report.write_text(json.dumps(self.raw_report),encoding="utf-8")

    def decisions(self,sources=(),candidates=()):
        return {"schemaVersion":1,"packetFingerprint":digest(self.packet),"sources":list(sources),"candidates":list(candidates)}

    def test_no_implicit_approval(self):
        self.assertEqual(apply(self.packet,self.decisions())["summary"],{"UNREVIEWED":1})
        self.assertEqual(apply(self.packet,self.decisions([self.source_decision]))["summary"],{"UNREVIEWED":1})

    def test_three_gates_required(self):
        self.assertEqual(apply(self.packet,self.decisions([self.source_decision],[self.candidate_decision]))["summary"],{"CLEARED":1})
        self.candidate_decision["editorialDecision"] = "HOLD"
        self.assertEqual(apply(self.packet,self.decisions([self.source_decision],[self.candidate_decision]))["summary"],{"HOLD":1})
        self.candidate_decision["attributionDecision"] = "REJECT"
        self.assertEqual(apply(self.packet,self.decisions([self.source_decision],[self.candidate_decision]))["summary"],{"REJECTED":1})

    def test_stale_and_incomplete_decisions(self):
        self.source_decision["rightsBasis"] = ""
        with self.assertRaises(ValueError):
            apply(self.packet,self.decisions([self.source_decision]))
        self.candidate_decision["evidenceFingerprint"] = "bad"
        with self.assertRaises(ValueError):
            apply(self.packet,self.decisions(candidates=[self.candidate_decision]))

    def test_catalog_and_text_binding(self):
        self.evidence["matches"][0]["paragraph"] = "Other text."
        self.write_report()
        with self.assertRaises(ValueError):
            prepare(self.catalog,self.report)
        self.raw_report["catalogSha256"] = "wrong"
        self.write_report()
        with self.assertRaises(ValueError):
            prepare(self.catalog,self.report)

    def test_risk_flags_are_not_approval(self):
        c = {"text":"“Truth.”","sourceTitle":"Book (translation)"}
        e = {**self.evidence,"occurrences":2,"matches":[{"paragraph":"He said: “Truth.”"}]}
        self.assertEqual(set(flags_for(c,e,{},True)),{"TRANSLATED_OR_ADAPTED_SOURCE","MULTIPLE_OCCURRENCES","NEAR_DUPLICATE","QUOTATION_OR_DIALOGUE_MARKS","CONTEXT_ATTRIBUTION_CUE"})


if __name__ == "__main__":
    unittest.main()
