"""Text -> expected ARPABET phonemes per word, via g2p_en (CMU Pronouncing
Dictionary, pure Python, offline after its one-time NLTK data download).

`expected_phonemes()` returns a **list of (word, phonemes) tuples in the
sentence's original word order** — deliberately NOT a `dict`. A prompt
sentence can repeat the same word ("the cat sat on the mat"), and a dict
keyed by word text would silently drop all but the last occurrence, losing
data `gop.py` needs. Consumers should walk this list positionally/by nearby
lookahead (see `phoneme/gop.py`), tolerating minor whisper-vs-prompt wording
mismatches (skip a whisper word with no corresponding entry here rather than
crashing) instead of assuming a perfect 1:1 alignment.

Each word's phoneme list is `list[tuple[str, int]]` of
`(bare_arpabet_phoneme, stress)`. `stress` is 0/1/2 for vowels (CMU dict
lexical stress marking: 0 = unstressed, 1 = primary, 2 = secondary) and -1
for consonants (which carry no stress marker in ARPABET). Stress is kept
around (rather than stripped) because stress level 0 marks schwa-eligible
unstressed syllables, which `phone_map.py`'s schwa-reduction rule depends on.
"""
from __future__ import annotations

import re

_STRESS_RE = re.compile(r"(\d)$")
_PHONEME_RE = re.compile(r"^[A-Z]+[0-2]?$")
_WORD_RE = re.compile(r"[A-Za-z']+")


def _split_phoneme(raw: str) -> tuple[str, int]:
    """'AH0' -> ('AH', 0); 'T' -> ('T', -1)."""
    match = _STRESS_RE.search(raw)
    if match:
        return raw[: match.start()], int(match.group(1))
    return raw, -1


def expected_phonemes(prompt_text: str) -> list[tuple[str, list[tuple[str, int]]]]:
    if not prompt_text or not prompt_text.strip():
        return []

    from g2p_en import G2p

    g2p = G2p()
    raw_tokens = g2p(prompt_text)

    # g2p_en's output is a flat token stream: ARPABET phoneme tokens for each
    # word, a literal " " token between words, and punctuation tokens (",",
    # ".", "?", ...) emitted verbatim. Group phoneme tokens into per-word
    # chunks using " " as the boundary, dropping punctuation tokens (they
    # aren't phonemes and don't match _PHONEME_RE).
    chunks: list[list[str]] = []
    current: list[str] = []
    for token in raw_tokens:
        if token == " ":
            if current:
                chunks.append(current)
                current = []
            continue
        if _PHONEME_RE.match(token):
            current.append(token)
        # else: punctuation token - not a phoneme, drop it
    if current:
        chunks.append(current)

    # The literal word text isn't preserved in g2p_en's phoneme stream, so
    # recover it by tokenizing the original prompt text the same way and
    # zipping positionally with the surviving (non-punctuation) chunks. This
    # is best-effort, not guaranteed-perfect alignment for edge cases like
    # numerals/hyphenation - acceptable given gop.py already tolerates
    # word-matching mismatches downstream.
    word_texts = _WORD_RE.findall(prompt_text)

    words: list[tuple[str, list[tuple[str, int]]]] = []
    for word_text, chunk in zip(word_texts, chunks):
        phonemes = [_split_phoneme(p) for p in chunk]
        words.append((word_text.lower(), phonemes))

    return words
