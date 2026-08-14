"""Local phoneme recognition via a Hugging Face Wav2Vec2 CTC phoneme model.

Lazy singleton loader, mirroring `app/services/transcription.py`'s
`_model`/`get_model()` pattern so importing this module (and therefore
`app.services.analysis_pipeline`) never eagerly pulls in `torch`/`transformers`
at process start-up — the heavy imports only happen inside `_load()`/
`recognize()`, the first time phoneme recognition is actually needed.

`recognize()` is CPU-bound and can be slow (plus, on first call, triggers a
one-time Hugging Face model download) — call it via `asyncio.to_thread` from
async callers, exactly like `app.services.transcription.transcribe`.
"""
from __future__ import annotations

from app.config import get_settings

_model = None
_processor = None


def _load():
    global _model, _processor
    if _model is None:
        from transformers import Wav2Vec2ForCTC, Wav2Vec2Processor

        settings = get_settings()
        _processor = Wav2Vec2Processor.from_pretrained(settings.phoneme_model_name)
        _model = Wav2Vec2ForCTC.from_pretrained(settings.phoneme_model_name)
        _model.eval()
    return _model, _processor


def recognize(audio_path: str) -> list[dict]:
    """Runs a mono/16kHz WAV file through the phoneme CTC model and returns the
    recognized phoneme sequence with approximate timestamps:

        [{"phoneme": str, "start": float, "end": float}, ...]

    `app/utils/audio.py` already converts every uploaded recording to
    mono/16kHz PCM16 WAV before the analysis pipeline ever touches it, so no
    resampling is normally required here; a defensive resample is still
    included in case this is ever called on audio from another source.

    Timestamp extraction: CTC models don't emit one logit frame per phoneme —
    they emit one frame per short, fixed-duration audio window, and the same
    predicted token is expected to repeat across several consecutive frames
    for a single phoneme (standard CTC behavior). This decodes that manually:
    take argmax per frame, collapse consecutive repeats of the same token into
    a single phoneme spanning the frame range, drop blank/pad frames, and
    convert frame indices to seconds using the model's own
    `inputs_to_logits_ratio` (samples of input audio per output frame) when
    available, falling back to spreading frames evenly across the audio
    duration otherwise.
    """
    import soundfile as sf
    import torch

    model, processor = _load()

    audio, sample_rate = sf.read(audio_path, dtype="float32")
    if audio.ndim > 1:
        audio = audio.mean(axis=1)

    target_sr = getattr(processor.feature_extractor, "sampling_rate", 16000)
    if sample_rate != target_sr:
        import torchaudio

        waveform = torch.from_numpy(audio).unsqueeze(0)
        waveform = torchaudio.functional.resample(waveform, sample_rate, target_sr)
        audio = waveform.squeeze(0).numpy()
        sample_rate = target_sr

    audio_duration_seconds = len(audio) / float(sample_rate) if sample_rate else 0.0

    inputs = processor(audio, sampling_rate=sample_rate, return_tensors="pt")
    with torch.no_grad():
        logits = model(inputs.input_values).logits  # (1, num_frames, vocab_size)

    num_frames = logits.shape[1]

    ratio = getattr(model.config, "inputs_to_logits_ratio", None)
    if ratio:
        frame_duration = float(ratio) / float(sample_rate)
    else:
        frame_duration = audio_duration_seconds / float(max(num_frames, 1))

    predicted_ids = torch.argmax(logits, dim=-1)[0].tolist()

    tokenizer = processor.tokenizer
    pad_token_id = getattr(tokenizer, "pad_token_id", None)
    blank_labels = {
        tokenizer.pad_token if hasattr(tokenizer, "pad_token") else None,
        getattr(tokenizer, "unk_token", None),
        getattr(tokenizer, "bos_token", None),
        getattr(tokenizer, "eos_token", None),
        "<pad>",
        "<unk>",
        "<s>",
        "</s>",
        "|",
        "",
        None,
    }

    phonemes: list[dict] = []
    prev_id: int | None = None
    span_start_frame: int | None = None

    def _flush(end_frame: int) -> None:
        nonlocal span_start_frame
        if span_start_frame is None or prev_id is None:
            return
        if prev_id == pad_token_id:
            span_start_frame = None
            return
        label = tokenizer.convert_ids_to_tokens(prev_id)
        if label in blank_labels:
            span_start_frame = None
            return
        phonemes.append(
            {
                "phoneme": label,
                "start": round(span_start_frame * frame_duration, 4),
                "end": round(end_frame * frame_duration, 4),
            }
        )
        span_start_frame = None

    for frame_idx, token_id in enumerate(predicted_ids):
        if token_id != prev_id:
            _flush(frame_idx)
            span_start_frame = frame_idx
            prev_id = token_id

    _flush(num_frames)

    return phonemes
