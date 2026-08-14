"""Reference listing of every tracked American English sound, for the
"Sounds" page — a from-the-ground-up reference the user can listen through,
independent of any specific recording. Reuses the same category taxonomy and
example words/sentences the scoring/coaching-text engine already uses
(`app.services.categories`, `app.services.coaching_text`), so this is just a
read-only view over existing data, not a second source of truth.
"""
from fastapi import APIRouter

from app.services.categories import CATEGORIES
from app.services.coaching_text import _PRACTICE_SENTENCES, _PRACTICE_WORDS

router = APIRouter(prefix="/sounds", tags=["sounds"])

# Mirrors input.md's own "Accent Categories To Track" grouping (Consonants /
# Vowels / Rhythm / Intonation), collapsed to three sections for the UI.
_GROUPS: dict[str, list[str]] = {
    "Consonants": ["w_v", "th", "american_r", "l_sound", "t_flap"],
    "Vowels": ["vowel_ae", "vowel_alpha", "vowel_er", "vowel_thought", "schwa"],
    "Rhythm & Intonation": [
        "rhythm_stress",
        "rhythm_speed",
        "rhythm_pauses",
        "rhythm_linking",
        "intonation_pitch",
        "intonation_ending",
        "intonation_emphasis",
    ],
}


@router.get("")
async def list_sounds():
    return [
        {
            "group": group,
            "sounds": [
                {
                    "category": code,
                    "display_name": CATEGORIES[code],
                    "practice_words": _PRACTICE_WORDS.get(code, []),
                    "practice_sentence": _PRACTICE_SENTENCES.get(code),
                }
                for code in codes
            ],
        }
        for group, codes in _GROUPS.items()
    ]
