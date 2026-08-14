"""Fills in human-readable coaching text for each detected issue.

Two-step process:

1. **Template step (always runs, deterministic, fully offline)**: fills
   `problem`/`american_version`/`practice_words`/`practice_sentence` from
   small per-category templates/lookup tables below. This alone produces a
   fully usable, complete `AnalysisResult` with no external dependency.
2. **Optional Ollama polish (best-effort, never blocking)**: if
   `settings.enable_coaching_text_llm`, sends the already-computed structured
   findings (category, word, severity_score - text only, never audio, and
   never used to *judge* pronunciation, only to phrase results that were
   already scored) to a local Ollama model in one batched call, asking for
   clearer/more natural phrasing. The entire interaction is wrapped in a
   blanket `try/except` - on any failure (Ollama not installed, not running,
   model not pulled, timeout, malformed response) it silently keeps the
   template text already filled in during step 1. This must never raise and
   must never meaningfully delay the pipeline when Ollama isn't available.
"""
from __future__ import annotations

import json

from app.services.categories import CATEGORIES

_PRACTICE_WORDS: dict[str, list[str]] = {
    "w_v": ["water", "wonder", "world", "winter"],
    "th": ["think", "three", "through"],
    "american_r": ["car", "return", "world", "order"],
    "l_sound": ["little", "people", "table", "well"],
    "t_flap": ["water", "better", "butter", "city"],
    "vowel_ae": ["cat", "man", "bad", "apple"],
    "vowel_alpha": ["father", "car", "hot", "not"],
    "vowel_er": ["work", "bird", "learn", "world"],
    "vowel_thought": ["thought", "talk", "law", "bought"],
    "schwa": ["about", "banana", "sofa", "camera"],
    "rhythm_stress": ["photograph", "photography", "photographic"],
    "rhythm_speed": ["We went to Washington last Wednesday."],
    "rhythm_pauses": ["The weather was wonderful when we went to work."],
    "rhythm_linking": ["turn it off", "not at all", "an apple"],
    "intonation_pitch": ["Really? That's wonderful news!"],
    "intonation_ending": ["I went to the store.", "Are you coming?"],
    "intonation_emphasis": ["I said THIS one, not that one."],
}

_PRACTICE_SENTENCES: dict[str, str] = {
    "w_v": "We went to Washington last Wednesday.",
    "th": "Three thin thieves thought thoroughly.",
    "american_r": "The runner arrived early in the morning.",
    "l_sound": "Little Lucy loves yellow balloons.",
    "t_flap": "Better water tastes better in the city.",
    "vowel_ae": "The black cat sat on the mat.",
    "vowel_alpha": "My father parked the car outside.",
    "vowel_er": "The bird was learning to work.",
    "vowel_thought": "I thought I bought the wrong sauce.",
    "schwa": "About a banana and a camera.",
    "rhythm_stress": "The photographer took a photograph.",
    "rhythm_speed": "The weather was wonderful when we went to work on Wednesday.",
    "rhythm_pauses": "Speak a little more smoothly, without so many long pauses.",
    "rhythm_linking": "Turn it off and put it away.",
    "intonation_pitch": "Really? That's wonderful news!",
    "intonation_ending": "I went to the store yesterday.",
    "intonation_emphasis": "I meant THIS one, not that one.",
}


# Human-friendly name of the *category's* target sound, for phrasing specific
# enough to act on (vs. just naming the category). Categories without an
# entry here (the prosody/intonation ones) fall back to the generic
# category-display-name phrasing - they're recording-level, not tied to one
# sound in one word.
_SOUND_NAME: dict[str, str] = {
    "w_v": "W",
    "th": "TH",
    "american_r": "R",
    "l_sound": "L",
    "t_flap": "flap T (the quick D-like tap in words like 'water')",
    "vowel_ae": "short-A (as in 'cat')",
    "vowel_alpha": "AH (as in 'father')",
    "vowel_er": "ER (as in 'work')",
    "vowel_thought": "AW (as in 'thought')",
    "schwa": "schwa (the relaxed, unstressed 'uh')",
}


def _template_problem(
    category: str,
    word: str | None,
    expected_ipa: str | None = None,
    recognized_ipa: str | None = None,
) -> str:
    display = CATEGORIES.get(category, category)
    sound = _SOUND_NAME.get(category)
    if word and sound and expected_ipa and recognized_ipa:
        return (
            f"In '{word}', your {sound} sound came out closer to /{recognized_ipa}/ "
            f"instead of the expected /{expected_ipa}/."
        )
    if word:
        return f"Your pronunciation of '{word}' showed a {display.lower()} issue."
    return f"This recording showed a {display.lower()} issue."


def _template_american_version(
    word: str | None, category: str | None = None, expected_ipa: str | None = None
) -> str | None:
    if not word:
        return None
    sound = _SOUND_NAME.get(category or "")
    if sound and expected_ipa:
        return f"'{word}' with a clear {sound} sound (/{expected_ipa}/ in General American English)"
    return f"'{word}' pronounced in General American English style"


def _fill_template(issue: dict) -> dict:
    filled = dict(issue)
    category = filled.get("category")
    word = filled.get("word")
    expected_ipa = filled.pop("_expected_ipa", None)
    recognized_ipa = filled.pop("_recognized_ipa", None)
    filled.pop("_expected_arpabet", None)

    if not filled.get("problem"):
        filled["problem"] = _template_problem(category, word, expected_ipa, recognized_ipa)
    if not filled.get("american_version"):
        filled["american_version"] = _template_american_version(word, category, expected_ipa)
    if not filled.get("practice_words"):
        filled["practice_words"] = list(_PRACTICE_WORDS.get(category, []))
    if not filled.get("practice_sentence"):
        filled["practice_sentence"] = _PRACTICE_SENTENCES.get(category)
    return filled


def enrich(issues: list[dict]) -> list[dict]:
    filled = [_fill_template(issue) for issue in issues]
    if not filled:
        return filled

    from app.config import get_settings

    settings = get_settings()
    if not settings.enable_coaching_text_llm:
        return filled

    try:
        _ollama_polish(filled, settings)
    except Exception:  # noqa: BLE001 - Ollama polish is best-effort, never fatal
        pass

    return filled


def _ollama_polish(issues: list[dict], settings) -> None:
    import ollama

    client = ollama.Client(host=settings.ollama_base_url, timeout=8)

    lines = []
    for i, issue in enumerate(issues):
        display = CATEGORIES.get(issue.get("category"), issue.get("category"))
        lines.append(
            f'{i}: category="{display}" word="{issue.get("word") or ""}" '
            f'severity_score={issue.get("severity_score")}'
        )
    prompt = (
        "You are an American English pronunciation coach. Below is a numbered list "
        "of already-detected pronunciation findings (category, word, severity score "
        "0-100 where lower is worse). For each numbered finding, write short, clear, "
        "encouraging coaching phrasing. Respond with ONLY a JSON object mapping each "
        "number (as a string) to an object with keys \"problem\", \"american_version\", "
        "and \"practice_sentence\". No markdown fences, no commentary.\n\n" + "\n".join(lines)
    )

    response = client.chat(
        model=settings.ollama_model,
        messages=[{"role": "user", "content": prompt}],
    )
    content = response["message"]["content"]
    parsed = json.loads(content)

    for i, issue in enumerate(issues):
        entry = parsed.get(str(i))
        if not isinstance(entry, dict):
            continue
        if entry.get("problem"):
            issue["problem"] = entry["problem"]
        if entry.get("american_version"):
            issue["american_version"] = entry["american_version"]
        if entry.get("practice_sentence"):
            issue["practice_sentence"] = entry["practice_sentence"]
