"""Closed taxonomy of accent/pronunciation issue categories.

The category taxonomy is intentionally closed (a fixed set of codes) rather
than free text so that cross-recording aggregation (top issues, most-improved,
accent profile) is reliable instead of drifting based on whatever wording an
analysis step happens to produce on a given run.

Moved verbatim from the deleted `app/services/llm/prompts.py` when the
analysis engine switched from a cloud multimodal LLM to a fully local
phoneme + prosody pipeline (see `app/services/analysis_pipeline.py`). The
codes themselves are depended on elsewhere (`phoneme/phone_map.py`,
`prosody.py`, `scoring.py`, `schemas/analysis.py`) and must not change.
"""

CATEGORIES: dict[str, str] = {
    "w_v": "W vs V",
    "th": "TH vs T/D",
    "american_r": "American R",
    "l_sound": "L sound",
    "t_flap": "T flap",
    "vowel_ae": "Vowel /æ/ (cat, man)",
    "vowel_alpha": "Vowel /ɑ/ (father)",
    "vowel_er": "Vowel /ɜr/ (work)",
    "vowel_thought": "Vowel /ɔ/ (thought)",
    "schwa": "Schwa reduction",
    "rhythm_stress": "Stressed vs unstressed syllables",
    "rhythm_speed": "Speaking speed",
    "rhythm_pauses": "Pauses",
    "rhythm_linking": "Word linking",
    "intonation_pitch": "Pitch variation",
    "intonation_ending": "Sentence endings",
    "intonation_emphasis": "Emphasis",
}
