"""Recording-level rhythm/intonation/pause analysis via praat-parselmouth.

These are heuristic scores measured against fixed, literature-derived
reference ranges (documented as module-level constants below) rather than a
direct comparison against a native-speaker reference recording of the same
sentence - there is no such reference in this MVP (that's the deferred
"shadowing" feature; see the build plan). That makes these numbers most
useful for within-person trend tracking over weeks (which is what the
Progress page needs), not a precision instrument. The reference ranges are
approximate and are an intended tuning point once real recordings are
available (same milestone as `phoneme/phone_map.py`'s rule table).

`parselmouth`/`numpy` are imported lazily inside `analyze()` so importing
this module (and therefore `app.services.analysis_pipeline`) doesn't
eagerly pull in those heavier dependencies at process start-up.
"""
from __future__ import annotations

# --- reference constants (approximate, literature-derived; not empirically
# calibrated for this app specifically) ---

# nPVI (normalized Pairwise Variability Index) for American English is
# typically cited in the high-50s to 60s in rhythm-metrics literature;
# syllable-timed languages/L2 varieties (incl. many Indian English varieties)
# tend lower, often in the 30s-40s.
NPVI_TARGET = 58.0
NPVI_TOLERANCE = 15.0

# Commonly cited comfortable conversational English speaking-rate range.
SPEAKING_RATE_MIN = 3.5
SPEAKING_RATE_MAX = 5.5

# Silence/total-duration ratio above which pausing starts to read as excessive.
PAUSE_RATIO_TARGET_MAX = 0.25
SILENCE_INTENSITY_MARGIN_DB = 15.0

# Pitch (F0) standard deviation floor, in Hz, below which intonation starts
# to read as flat/monotone.
PITCH_STDDEV_FLOOR_HZ = 15.0

# Inter-word gap, in seconds, beyond which a gap looks like a break in
# linking rather than natural word-to-word flow.
LARGE_WORD_GAP_SECONDS = 0.25
LARGE_WORD_GAP_RATIO_THRESHOLD = 0.2


def _clamp(value: float, lo: float = 0.0, hi: float = 100.0) -> float:
    return max(lo, min(hi, value))


def _score_from_deviation(value: float, target: float, tolerance: float) -> float:
    """Maps |value - target| relative to `tolerance` onto a 0-100 severity
    score: at target -> 100, one tolerance-width away -> ~40, further -> 0."""
    if tolerance <= 0:
        return 100.0 if value == target else 0.0
    deviation = abs(value - target) / tolerance
    return _clamp(100.0 - 60.0 * deviation)


def _issue(category: str, severity_score: float, problem: str) -> dict:
    return {
        "word": None,
        "category": category,
        "problem": problem,
        "severity_score": _clamp(severity_score),
        "american_version": None,
        "practice_words": [],
        "practice_sentence": None,
    }


def _detect_syllable_nuclei(times, values) -> list[float]:
    """Local peaks in intensity above a threshold, used as a lightweight
    syllable-nuclei proxy (no dedicated syllabifier available offline)."""
    import numpy as np

    if len(values) == 0:
        return []
    threshold = float(np.mean(values)) - 3.0
    min_gap = 0.15  # seconds, avoid double-counting a single syllable
    nuclei: list[float] = []
    last_peak_time = -min_gap
    for i in range(1, len(values) - 1):
        if values[i] < threshold:
            continue
        if values[i] >= values[i - 1] and values[i] >= values[i + 1]:
            t = times[i]
            if t - last_peak_time >= min_gap:
                nuclei.append(t)
                last_peak_time = t
    return nuclei


def _npvi(durations: list[float]) -> float | None:
    if len(durations) < 2:
        return None
    total = 0.0
    count = 0
    for d1, d2 in zip(durations, durations[1:]):
        denom = (d1 + d2) / 2
        if denom <= 0:
            continue
        total += abs(d1 - d2) / denom
        count += 1
    if count == 0:
        return None
    return 100.0 * total / count


def _silence_ratio(values) -> float:
    import numpy as np

    if len(values) < 2:
        return 0.0
    threshold = float(np.mean(values)) - SILENCE_INTENSITY_MARGIN_DB
    silent = values < threshold
    return float(np.count_nonzero(silent)) / float(len(values))


def _count_peaks(times, values) -> int:
    import numpy as np

    if len(values) == 0:
        return 0
    threshold = float(np.mean(values)) + float(np.std(values)) * 0.5
    min_gap = 0.2
    count = 0
    last_peak = -min_gap
    for i in range(1, len(values) - 1):
        if values[i] < threshold:
            continue
        if values[i] >= values[i - 1] and values[i] >= values[i + 1]:
            if times[i] - last_peak >= min_gap:
                count += 1
                last_peak = times[i]
    return count


def extract_profile(audio_path: str) -> dict:
    """Raw prosody measurements for charting/comparison (shadowing feature),
    as opposed to `analyze()`'s pass/fail issue dicts. Both a reference clip
    (Piper reading a passage) and a user's shadow attempt run through this
    same function so their outputs are directly comparable.

    Returns:
        {
          "duration": float,
          "pitch_contour": [{"t": float 0-1 (normalized), "hz": float}, ...],
          "syllable_times": [float 0-1, ...] (normalized nucleus positions),
          "npvi": float | None,
          "syllable_rate": float,  # syllables/sec
        }

    Time is normalized to [0, 1] (fraction of the clip's own duration) since
    a reference and a shadow attempt are essentially never the same exact
    length - comparing by position-in-utterance is meaningful, comparing by
    raw seconds isn't.
    """
    import parselmouth

    sound = parselmouth.Sound(audio_path)
    duration = sound.get_total_duration()
    if not duration or duration <= 0:
        return {"duration": 0.0, "pitch_contour": [], "syllable_times": [], "npvi": None, "syllable_rate": 0.0}

    pitch = sound.to_pitch()
    pitch_times = pitch.xs()
    f0_values = pitch.selected_array["frequency"]

    pitch_contour = [
        {"t": round(float(t) / duration, 4), "hz": round(float(hz), 1)}
        for t, hz in zip(pitch_times, f0_values)
        if hz > 0
    ]

    intensity = sound.to_intensity()
    intensity_times = intensity.xs()
    intensity_values = intensity.values[0]
    nuclei_times = _detect_syllable_nuclei(intensity_times, intensity_values)
    syllable_times = [round(t / duration, 4) for t in nuclei_times]

    npvi = None
    if len(nuclei_times) >= 3:
        durations = [nuclei_times[i + 1] - nuclei_times[i] for i in range(len(nuclei_times) - 1)]
        npvi = _npvi(durations)

    syllable_rate = len(nuclei_times) / duration if duration else 0.0

    return {
        "duration": round(duration, 3),
        "pitch_contour": pitch_contour,
        "syllable_times": syllable_times,
        "npvi": round(npvi, 1) if npvi is not None else None,
        "syllable_rate": round(syllable_rate, 2),
    }


def analyze(audio_path: str, word_timestamps: list[dict] | None = None) -> list[dict]:
    """Returns a list of issue dicts (same shape as `phoneme/gop.py`'s
    output, but `word=None` for all of these - recording-level, not
    word-specific): rhythm_stress, rhythm_speed, rhythm_pauses,
    rhythm_linking, intonation_pitch, intonation_ending, intonation_emphasis.
    Only emits an issue when the measured value falls meaningfully outside
    the reference range - clean recordings can produce zero issues here.
    """
    import numpy as np
    import parselmouth

    sound = parselmouth.Sound(audio_path)
    duration = sound.get_total_duration()
    if not duration or duration <= 0:
        return []

    issues: list[dict] = []

    pitch = sound.to_pitch()
    pitch_times = pitch.xs()
    f0_values = pitch.selected_array["frequency"]
    voiced = f0_values[f0_values > 0]

    intensity = sound.to_intensity()
    intensity_times = intensity.xs()
    intensity_values = intensity.values[0]

    nuclei_times = _detect_syllable_nuclei(intensity_times, intensity_values)

    # --- rhythm_stress: nPVI over inter-syllable-nucleus intervals ---
    if len(nuclei_times) >= 3:
        durations = [nuclei_times[i + 1] - nuclei_times[i] for i in range(len(nuclei_times) - 1)]
        npvi = _npvi(durations)
        if npvi is not None:
            score = _score_from_deviation(npvi, NPVI_TARGET, NPVI_TOLERANCE)
            if score < 75 and npvi < NPVI_TARGET:
                issues.append(
                    _issue(
                        "rhythm_stress",
                        score,
                        "Speech rhythm reads as more evenly-timed than the stress-timed "
                        f"rhythm typical of American English (measured variability ~{npvi:.0f}, "
                        f"typical target ~{NPVI_TARGET:.0f}).",
                    )
                )

    # --- rhythm_speed: syllable rate ---
    syllable_rate = len(nuclei_times) / duration if duration else 0.0
    if syllable_rate and (syllable_rate < SPEAKING_RATE_MIN or syllable_rate > SPEAKING_RATE_MAX):
        target = (SPEAKING_RATE_MIN + SPEAKING_RATE_MAX) / 2
        tolerance = SPEAKING_RATE_MAX - SPEAKING_RATE_MIN
        score = _score_from_deviation(syllable_rate, target, tolerance)
        issues.append(
            _issue(
                "rhythm_speed",
                score,
                f"Speaking rate measured at about {syllable_rate:.1f} syllables/sec, outside "
                f"the typical comfortable conversational range (~{SPEAKING_RATE_MIN:.1f}-"
                f"{SPEAKING_RATE_MAX:.1f} syllables/sec).",
            )
        )

    # --- rhythm_pauses: silence ratio ---
    silence_ratio = _silence_ratio(intensity_values)
    if silence_ratio > PAUSE_RATIO_TARGET_MAX:
        score = _clamp(
            100.0 - 100.0 * (silence_ratio - PAUSE_RATIO_TARGET_MAX) / max(PAUSE_RATIO_TARGET_MAX, 0.01)
        )
        issues.append(
            _issue(
                "rhythm_pauses",
                score,
                f"Pauses make up about {silence_ratio * 100:.0f}% of the recording, more than "
                "typical for natural conversational pacing.",
            )
        )

    # --- rhythm_linking: inter-word gaps ---
    if word_timestamps and len(word_timestamps) >= 2:
        gaps = []
        for a, b in zip(word_timestamps, word_timestamps[1:]):
            if a.get("end") is not None and b.get("start") is not None:
                gaps.append(max(0.0, b["start"] - a["end"]))
        if gaps:
            large_gaps = [g for g in gaps if g > LARGE_WORD_GAP_SECONDS]
            large_ratio = len(large_gaps) / len(gaps)
            if large_ratio > LARGE_WORD_GAP_RATIO_THRESHOLD:
                score = _clamp(100.0 - 200.0 * large_ratio)
                issues.append(
                    _issue(
                        "rhythm_linking",
                        score,
                        "Several unusually long gaps between consecutive words suggest words "
                        "aren't being linked together as smoothly as in natural American English.",
                    )
                )

    # --- intonation_pitch: pitch variance ---
    if len(voiced) >= 5:
        pitch_std = float(np.std(voiced))
        if pitch_std < PITCH_STDDEV_FLOOR_HZ:
            score = _clamp(100.0 * (pitch_std / PITCH_STDDEV_FLOOR_HZ))
            issues.append(
                _issue(
                    "intonation_pitch",
                    score,
                    f"Pitch stays fairly flat across the recording (std dev ~{pitch_std:.0f} Hz), "
                    "which can read as monotone rather than expressive American intonation.",
                )
            )

        # --- intonation_ending: falling contour over the last ~500ms of voiced speech ---
        tail_start = max(0.0, duration - 0.5)
        tail_mask = (pitch_times >= tail_start) & (f0_values > 0)
        tail_values = f0_values[tail_mask]
        if len(tail_values) >= 4:
            half = len(tail_values) // 2
            first_half, second_half = tail_values[:half], tail_values[half:]
            delta = float(np.mean(second_half) - np.mean(first_half))
            if delta > 5.0:  # rising instead of the expected declarative fall
                score = _clamp(70.0 - delta)
                issues.append(
                    _issue(
                        "intonation_ending",
                        score,
                        "Pitch rises toward the end of the sentence rather than falling, which "
                        "can sound like a question instead of a statement.",
                    )
                )

    # --- intonation_emphasis: peak count relative to word count ---
    if word_timestamps:
        peaks = _count_peaks(intensity_times, intensity_values)
        word_count = max(1, len(word_timestamps))
        peak_ratio = peaks / word_count
        if peak_ratio < 0.4:
            score = _clamp(100.0 * (peak_ratio / 0.4))
            issues.append(
                _issue(
                    "intonation_emphasis",
                    score,
                    "Few clear emphasis peaks were detected relative to the number of words, "
                    "suggesting stressed words aren't being emphasized as strongly as in "
                    "natural American speech.",
                )
            )

    return issues
