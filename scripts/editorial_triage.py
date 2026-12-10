"""Deterministic editorial hints, not approval or verification."""
import re
import unicodedata
from collections import Counter

RULES = {
    "pl": {
        "boilerplate": r"^(?:fundacja wolne lektury|wydawca\b(?=\s*:)|tekst opracowany|utwór udostępniony|utwór opracowany został w ramach projektu wolne lektury|wydanie elektroniczne|licencja|domena publiczna|przypis (?:redakcyjny|edytorski))\b",
        "heading": r"^(?:rozdział|księga|część|tom)\s+(?:[ivxlcdm]+|\d+|pierwsz\w*|drug\w*|trzeci\w*)\s*[.:]?$",
        "reflection": r"\b(?:życi\w*|prawd\w*|miłoś\w*|miłości\w*|wolnoś\w*|ludzko\w*|szczęś\w*|mądroś\w*|nadziej\w*|sumieni\w*|cierpieni\w*|śmier\w*|sprawiedliwoś\w*)\b",
        "generalization": r"\b(?:każdy|nikt|zawsze|nigdy|wszyscy|nie ma|nie można|trzeba|warto|ktokolwiek|każdemu|każdego)\b",
        "speech": r"\b(?:powiedział\w*|rzekł\w*|spytał\w*|zapytał\w*|szepnął\w*|odparł\w*|zawołał\w*|dodał\w*|dodawał\w*|mówił\w*|odpowiedział\w*|westchnął\w*|westchnęł\w*|mruknął\w*|mruknęł\w*|krzyknął\w*|krzyknęł\w*)\b",
        "context": r"\b(?:obok niego|obok niej|obok mnie|ten człowiek|taki człowiek|jakiś człowiek|tego dnia|w tej chwili|panna [a-ząćęłńóśźż]+|pan [a-ząćęłńóśźż]+)\b|^(?:a on|a ona|wtedy|tymczasem|potem|następnie|wreszcie|jeżeli to|gdyby zaś)\b",
        "narrative": r"\b(?:stał(?:a|o|i|y)?|siedział\w*|leżał\w*|wyszedł\w*|wyszła\w*|wszedł\w*|weszła\w*|usiadł\w*|zdjął\w*|zdjęł\w*|spojrzał\w*|uśmiechnął\w*|umilkł\w*|dotknąwszy|zarost\w*|kapot\w*|młody człowiek|ubogi człowiek)\b",
    },
    "en": {
        "boilerplate": r"^(?:project gutenberg|this ebook|copyright notice|all rights reserved|produced by|transcriber's note|public domain|license terms)\b",
        "heading": r"^(?:chapter|book|part|volume)\s+(?:[ivxlcdm]+|\d+|one|two|three)\s*[.:]?$",
        "reflection": r"\b(?:life|truth|love|freedom|wisdom|happiness|hope|conscience|suffering|death|justice|humanity|courage|virtue)\b",
        "generalization": r"\b(?:everyone|nobody|always|never|all people|one must|we must|there is no|whoever|every)\b",
        "speech": r"\b(?:said|asked|replied|whispered|exclaimed|answered|added)\b",
        "context": r"^(?:then|meanwhile|afterwards|at that moment|he then|she then)\b|\b(?:beside him|beside her|that morning|that afternoon|the following day)\b",
        "narrative": r"\b(?:sat down|stood up|walked into|walked out|entered the room|took off his hat|looked at him|looked at her)\b",
    },
}


def assess(text, language):
    """Return score, flags and exclusion reason without modifying input."""
    rules = RULES[language]
    stripped = unicodedata.normalize("NFC", text).strip()
    plain = stripped.strip("—–- \u201e\u201c\u201d\"'")
    lower = plain.casefold()
    flags = []
    score = 0
    exclusion = None
    for reason in ("boilerplate", "heading"):
        if re.search(rules[reason], lower):
            exclusion = reason
            flags.append(reason)
            break
    if re.search(r"https?://|www\.|creativecommons\.org", lower):
        exclusion = exclusion or "web_metadata"
        flags.append("web_metadata")
    if not plain or not plain[0].isupper() or not re.search(r"[.!?]$", plain) or plain.endswith(("...", "…")):
        score -= 4
        flags.append("possible_fragment")
    if stripped.startswith(("—", "–", "-")):
        score -= 1
        flags.append("dialogue")
    if re.search(rules["speech"], lower):
        score -= 3
        flags.append("speech_attribution")
    if re.search(rules["context"], lower):
        score -= 2
        flags.append("context_dependency")
    # Detect punctuation imbalance without changing the stored excerpt.
    if (stripped.count("(") != stripped.count(")") or
            stripped.count("[") != stripped.count("]") or
            stripped.count('"') % 2 or
            stripped.count("„") + stripped.count("“") != stripped.count("”")):
        score -= 2
        flags.append("possible_unbalanced_punctuation")
    if re.search(rules["narrative"], lower):
        score -= 3
        flags.append("narrative_indicator")
    if re.search(r"\b\d{3,4}\b|\d\s*%|\b\d+\s*(?:rubli|złotych|dollars|pounds)\b", lower):
        score -= 1
        flags.append("specific_numeric_detail")
    if re.search(rules["reflection"], lower):
        score += 3
        flags.append("reflective_vocabulary")
    if re.search(rules["generalization"], lower):
        score += 2
        flags.append("generalization")
    if 45 <= sum(c.isalpha() for c in plain) <= 130:
        score += 1
        flags.append("preferred_length")
    return {"score": score, "flags": flags, "exclusion": exclusion}


def rank_candidates(records, limit, min_score=None):
    """Return selected records, audit of all eligible records, and metrics."""
    ranked = []
    audit = []
    for record in records:
        hints = assess(record["text"], record["originalLanguage"])
        ranked.append((record, hints))
    ranked.sort(key=lambda pair: (-pair[1]["score"], pair[0]["id"]))
    selected = []
    for record, hints in ranked:
        if hints["exclusion"]:
            disposition = "excluded"
        elif min_score is not None and hints["score"] < min_score:
            disposition = "below_threshold"
        elif len(selected) >= limit:
            disposition = "over_limit"
        else:
            disposition = "selected"
            selected.append(record)
        audit.append({"candidate": record, **hints, "disposition": disposition})
    metrics = {
        "eligible": len(audit),
        "dispositions": dict(Counter(row["disposition"] for row in audit)),
        "flags": dict(Counter(flag for row in audit for flag in row["flags"])),
        "exclusions": dict(Counter(row["exclusion"] for row in audit if row["exclusion"])),
        "scores": dict(Counter(str(row["score"]) for row in audit)),
    }
    return selected, audit, metrics
