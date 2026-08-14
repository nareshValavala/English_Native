from pathlib import Path

from pydub import AudioSegment


def convert_to_wav(input_path: Path) -> Path:
    """Converts an arbitrary audio file to a canonical mono/16kHz/PCM16 WAV file,
    saved alongside the input (stem with any trailing "_raw" stripped, ".wav" extension).
    """
    input_path = Path(input_path)
    audio = AudioSegment.from_file(input_path)
    audio = audio.set_channels(1).set_frame_rate(16000).set_sample_width(2)

    stem = input_path.stem
    if stem.endswith("_raw"):
        stem = stem[: -len("_raw")]

    output_path = input_path.with_name(f"{stem}.wav")
    audio.export(output_path, format="wav")
    return output_path


def clip_wav(
    src: Path, start: float, end: float, out_path: Path, pad: float = 0.05, fade: float = 0.01
) -> Path:
    """Extracts [start-pad, end+pad] seconds from `src` into `out_path`, with a
    short fade in/out to avoid clicks at the cut points. Used to play back a
    single word from a user's own recording, given its whisper-derived
    (word_start, word_end) timestamp - see `PronunciationIssue.word_start`."""
    import numpy as np
    import soundfile as sf

    audio, sample_rate = sf.read(str(src), dtype="float32")
    if audio.ndim > 1:
        audio = audio.mean(axis=1)

    lo = max(0, int((start - pad) * sample_rate))
    hi = min(len(audio), int((end + pad) * sample_rate))
    segment = audio[lo:hi].copy()

    fade_n = min(int(fade * sample_rate), len(segment) // 2)
    if fade_n > 0:
        segment[:fade_n] *= np.linspace(0.0, 1.0, fade_n, dtype="float32")
        segment[-fade_n:] *= np.linspace(1.0, 0.0, fade_n, dtype="float32")

    out_path.parent.mkdir(parents=True, exist_ok=True)
    sf.write(str(out_path), segment, sample_rate)
    return out_path
