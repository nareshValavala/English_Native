"""Goodness-of-pronunciation (GOP)-style per-word scoring.

Aligns each word's expected ARPABET phoneme sequence (from `phoneme/g2p.py`)
against the phonemes actually recognized within that word's time window (from
`phoneme/recognizer.py`, windowed using whisper's word-level timestamps from
`app.services.transcription.transcribe`), classifies mismatches via
`phoneme/phone_map.py`, and emits one issue dict per word that has at least
one classified mismatch.

Output shape mirrors `app.schemas.analysis.AnalysisIssue` fields (as plain
dicts, filled in further by `app.services.coaching_text.enrich`):
`word`, `category`, `problem` (placeholder, filled by coaching_text),
`severity_score`, `american_version` (placeholder), `practice_words`
(placeholder), `practice_sentence` (placeholder).
"""
from __future__ import annotations

from app.services.phoneme.phone_map import arpabet_to_ipa, classify_substitution

_LOOKAHEAD = 4

# A word only gets reported as an issue once mismatches make up a large
# enough share of its expected phonemes. Without this floor, a single
# mismatched phoneme in a long word (plausibly just recognizer/alignment
# noise - whisper's word timing and the phoneme recognizer are two
# independent models glued together by timestamps, which don't always line
# up perfectly) was enough to flag it, which was burying real signal under a
# wall of 15-20+ issues per recording. Tune this down if real recordings show
# genuine problems getting filtered out; tune it up if noise still dominates.
_ISSUE_SEVERITY_THRESHOLD = 70.0


def _clean_word(word: str) -> str:
    return "".join(ch for ch in word.lower() if ch.isalpha() or ch == "'")


def _display_word(word: str) -> str:
    """Trims whitespace/punctuation whisper attaches to word tokens (e.g. a
    leading space, or a trailing period/comma) while preserving internal
    apostrophes and original casing (so "Robert," -> "Robert", "world's"
    stays "world's")."""
    return word.strip().strip(".,!?;:\"“”")


def _align(expected: list[str], recognized: list[str]) -> list[tuple[str | None, str | None]]:
    """Simple Needleman-Wunsch global alignment (small per-word sequences, no
    external library needed). Returns a list of (expected, recognized) pairs
    in order; `None` marks a gap (deletion from/insertion into the expected
    sequence)."""
    n, m = len(expected), len(recognized)
    GAP = -1
    MATCH = 2
    MISMATCH = -1

    score = [[0] * (m + 1) for _ in range(n + 1)]
    for i in range(1, n + 1):
        score[i][0] = i * GAP
    for j in range(1, m + 1):
        score[0][j] = j * GAP
    for i in range(1, n + 1):
        for j in range(1, m + 1):
            diag = score[i - 1][j - 1] + (MATCH if expected[i - 1] == recognized[j - 1] else MISMATCH)
            up = score[i - 1][j] + GAP
            left = score[i][j - 1] + GAP
            score[i][j] = max(diag, up, left)

    aligned: list[tuple[str | None, str | None]] = []
    i, j = n, m
    while i > 0 or j > 0:
        if (
            i > 0
            and j > 0
            and score[i][j]
            == score[i - 1][j - 1] + (MATCH if expected[i - 1] == recognized[j - 1] else MISMATCH)
        ):
            aligned.append((expected[i - 1], recognized[j - 1]))
            i -= 1
            j -= 1
        elif i > 0 and score[i][j] == score[i - 1][j] + GAP:
            aligned.append((expected[i - 1], None))
            i -= 1
        else:
            aligned.append((None, recognized[j - 1]))
            j -= 1
    aligned.reverse()
    return aligned


def _score_one_word(
    word: str,
    phoneme_seq: list[tuple[str, int]],
    recognized_seq: list[str],
    word_start: float | None = None,
    word_end: float | None = None,
) -> dict | None:
    if not phoneme_seq or not recognized_seq:
        # No expected phonemes, or nothing recognized in this word's window
        # (e.g. it fell in a silence/VAD gap) - can't score meaningfully.
        return None

    expected_arpabet = [p for p, _stress in phoneme_seq]
    expected_ipa = [arpabet_to_ipa(p) for p in expected_arpabet]

    alignment = _align(expected_ipa, recognized_seq)

    mismatches: list[tuple[str, str, str]] = []  # (category, expected_arpabet, recognized_ipa)
    expected_cursor = -1
    for exp_ipa, rec in alignment:
        if exp_ipa is not None:
            expected_cursor += 1
        if exp_ipa is None:
            continue  # insertion in the recognized stream - nothing expected to compare
        if rec is not None and exp_ipa == rec:
            continue  # clean match

        idx = expected_cursor
        arpabet = expected_arpabet[idx]
        stress = phoneme_seq[idx][1]
        prev_arpabet = expected_arpabet[idx - 1] if idx > 0 else None
        next_arpabet = expected_arpabet[idx + 1] if idx + 1 < len(expected_arpabet) else None

        category = classify_substitution(
            arpabet,
            rec or "",
            stress=stress,
            prev_expected_arpabet=prev_arpabet,
            next_expected_arpabet=next_arpabet,
        )
        if category:
            mismatches.append((category, arpabet, rec or ""))

    if not mismatches:
        return None

    total_expected = max(1, len(expected_arpabet))
    severity_score = 100.0 - 100.0 * (len(mismatches) / total_expected)
    severity_score = max(0.0, min(100.0, severity_score))

    if severity_score >= _ISSUE_SEVERITY_THRESHOLD:
        # Not severe enough relative to the word's length to confidently call
        # out - see _ISSUE_SEVERITY_THRESHOLD's docstring.
        return None

    top_category, top_expected_arpabet, top_recognized = mismatches[0]

    return {
        # Whisper word tokens carry punctuation/whitespace (e.g. " was",
        # "restaurant.") as tokenization artifacts - strip it so it never
        # leaks into the DB, the UI, or coaching text templates.
        "word": _display_word(word),
        "category": top_category,
        "problem": "",
        "severity_score": severity_score,
        "american_version": None,
        "practice_words": [],
        "practice_sentence": None,
        # Whisper's own word-level timing in the original recording (not the
        # recognized-phoneme window) - lets the frontend clip and play back
        # exactly this word from the user's own audio, for an actual "hear
        # mine vs. hear it correctly" comparison rather than just showing text.
        "word_start": word_start,
        "word_end": word_end,
        # Consumed by coaching_text.py for more specific phrasing than a
        # generic category-only template; not part of the persisted schema.
        "_expected_arpabet": top_expected_arpabet,
        "_expected_ipa": arpabet_to_ipa(top_expected_arpabet),
        "_recognized_ipa": top_recognized,
    }


def score_words(
    expected: list[tuple[str, list[tuple[str, int]]]],
    recognized: list[dict],
    word_timestamps: list[dict],
) -> list[dict]:
    if not expected or not word_timestamps:
        return []

    issues: list[dict] = []
    cursor = 0

    for wt in word_timestamps:
        whisper_word = _clean_word(wt.get("word", ""))
        if not whisper_word:
            continue

        match_idx = None
        for offset in range(_LOOKAHEAD):
            idx = cursor + offset
            if idx >= len(expected):
                break
            expected_word, _phonemes = expected[idx]
            if _clean_word(expected_word) == whisper_word:
                match_idx = idx
                break
        if match_idx is None:
            # No corresponding expected word nearby - tolerate the mismatch
            # (whisper transcript and the original prompt text can diverge)
            # rather than crashing or misaligning everything downstream.
            continue

        cursor = match_idx + 1
        _word_text, phoneme_seq = expected[match_idx]

        word_start = wt.get("start")
        word_end = wt.get("end")
        window = [
            r
            for r in recognized
            if r.get("start") is not None
            and r.get("end") is not None
            and word_start is not None
            and word_end is not None
            and r["start"] < word_end
            and r["end"] > word_start
        ]
        window.sort(key=lambda r: r["start"])
        recognized_seq = [r["phoneme"] for r in window]

        issue = _score_one_word(
            wt.get("word", ""), phoneme_seq, recognized_seq, word_start, word_end
        )
        if issue is not None:
            issues.append(issue)

    return issues
