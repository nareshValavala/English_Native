"""Indian-English -> General American English phoneme substitution rule table.

This is the actual accent-linguistics knowledge that makes the local analysis
engine useful, and it is intentionally a *first pass*: a small set of rules
grounded in well-documented Indian English phonology (dental/alveolar stops
replacing TH, W/V merger in some regional varieties, retroflex or tapped R,
"clear" L where GenAm uses a dark/velarized L, little to no vowel reduction
in unstressed syllables, retained T instead of the American flap, etc.).

It is expected to be tuned against real recordings once they're available
(see the build plan's milestone 14: "record ~20 sample sentences, tune
phone_map.py's rule table and prosody.py's reference ranges against real
results") - that is an intentional iterative step inherent to a heuristic,
non-cloud-LLM approach, not a shortcut taken here. Not user-facing.
"""
from __future__ import annotations

# ARPABET (g2p_en / CMU Pronouncing Dictionary) -> IPA, ~40 standard entries.
ARPABET_TO_IPA: dict[str, str] = {
    "AA": "ɑ",
    "AE": "æ",
    "AH": "ʌ",
    "AO": "ɔ",
    "AW": "aʊ",
    "AY": "aɪ",
    "B": "b",
    "CH": "tʃ",
    "D": "d",
    "DH": "ð",
    "EH": "ɛ",
    "ER": "ɜr",
    "EY": "eɪ",
    "F": "f",
    "G": "g",
    "HH": "h",
    "IH": "ɪ",
    "IY": "i",
    "JH": "dʒ",
    "K": "k",
    "L": "l",
    "M": "m",
    "N": "n",
    "NG": "ŋ",
    "OW": "oʊ",
    "OY": "ɔɪ",
    "P": "p",
    "R": "r",
    "S": "s",
    "SH": "ʃ",
    "T": "t",
    "TH": "θ",
    "UH": "ʊ",
    "UW": "u",
    "V": "v",
    "W": "w",
    "Y": "j",
    "Z": "z",
    "ZH": "ʒ",
}

VOWEL_ARPABET = {
    "AA", "AE", "AH", "AO", "AW", "AY", "EH", "ER", "EY", "IH", "IY", "OW", "OY", "UH", "UW",
}

_SCHWA_LIKE = {"ə", "ɐ", "ɚ"}


def arpabet_to_ipa(phoneme: str) -> str:
    return ARPABET_TO_IPA.get(phoneme.upper(), phoneme.lower())


def _norm(p: str | None) -> str:
    """Loose normalization for recognized (espeak/IPA-ish) phoneme strings,
    which can carry stress marks, length marks, or minor diacritics that
    don't matter for coarse substitution classification."""
    if not p:
        return ""
    return p.strip().replace("ˈ", "").replace("ˌ", "").replace("ː", "").lower()


def _base_arpabet(token: str | None) -> str | None:
    if token is None:
        return None
    return token.upper().rstrip("012")


def classify_substitution(
    expected_arpabet: str,
    recognized_phoneme: str,
    *,
    stress: int = -1,
    prev_expected_arpabet: str | None = None,
    next_expected_arpabet: str | None = None,
) -> str | None:
    """Given an expected ARPABET phoneme (from `phoneme/g2p.py`) and a
    recognized phoneme string (from the wav2vec2 espeak/IPA phoneme
    recognizer, `phoneme/recognizer.py`) that an alignment step found did not
    match cleanly, return the closed-taxonomy category code (a key of
    `app.services.categories.CATEGORIES`) that best explains the mismatch, or
    `None` if it doesn't fit any specific documented rule below - don't
    force-fit alignment noise into a category just to produce an answer.
    """
    expected = expected_arpabet.upper()
    expected_ipa = _norm(arpabet_to_ipa(expected))
    got = _norm(recognized_phoneme)
    got_head = got[:1] if got else ""

    # --- W vs V ---
    if expected == "W" and got.startswith("v"):
        return "w_v"
    if expected == "V" and got.startswith("w"):
        return "w_v"

    # --- TH (dental fricatives produced as stops/sibilants) ---
    if expected in ("TH", "DH") and got_head in ("t", "d", "s", "z"):
        return "th"

    # --- American R (missing, tapped, or substantially different) ---
    if expected == "R" and got_head not in ("r", "ɹ", "ɻ", "ɚ"):
        return "american_r"

    # --- L sound (esp. syllable-final/dark L mismatches) ---
    if expected == "L" and got_head != "l":
        return "l_sound"

    # --- T flap: intervocalic T (flap-eligible) produced as a full stop ---
    if expected == "T":
        prev_base = _base_arpabet(prev_expected_arpabet)
        next_base = _base_arpabet(next_expected_arpabet)
        flap_eligible = prev_base in VOWEL_ARPABET and next_base in VOWEL_ARPABET
        if flap_eligible and got_head in ("t", "d") and "ɾ" not in got:
            return "t_flap"

    # --- Vowels: expected a specific target vowel, got something else ---
    if expected == "AE" and got_head and "æ" not in got:
        return "vowel_ae"
    if expected == "AA" and got_head and "ɑ" not in got and "a" not in got:
        return "vowel_alpha"
    if expected == "ER" and got_head and not ({"ɜ", "ɚ"} & set(got)) and "er" not in got:
        return "vowel_er"
    if expected == "AO" and got_head and "ɔ" not in got:
        return "vowel_thought"

    # --- Schwa reduction: unstressed vowel produced as a full, undiminished vowel ---
    if stress == 0 and expected in VOWEL_ARPABET and got_head and got_head not in _SCHWA_LIKE and "ə" not in got:
        return "schwa"

    return None
