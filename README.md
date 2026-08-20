# Personal American Accent Coach

A local-first speech-coaching app: record a passage, get pronunciation, rhythm, and intonation feedback scored against General American English, and track improvement over time — with a full phoneme reference, a structured lesson curriculum, and spoken examples throughout. Everything runs on your own machine. No cloud speech APIs, no accounts, no per-use cost, and no audio or transcript ever leaves your computer.

## Why this exists

Most accent-training apps either bill by the minute or run your voice through a cloud model you have no visibility into. This project takes the opposite approach on purpose: it's built as a personal tool, not a product, so every design choice favors privacy and cost over polish. The actual scoring works the way dedicated pronunciation-assessment research tools do — comparing the phonemes you produced against the phonemes you were expected to produce — rather than asking a general-purpose chat model to "listen" to audio and describe what it heard.

## Demo video

[![Watch the demo](docs/screenshots/shadowing-duet-results.png)](docs/demo.mp4)

A ~80s walkthrough — record a passage, the Sounds reference, and the guided Shadowing feature (live pitch chart + real acoustic stress marking, then the Duet comparison). Click the image above or open [`docs/demo.mp4`](docs/demo.mp4) directly. Silent, with a music bed — no narration.

## Screenshots

| Record | Sounds reference |
|---|---|
| ![Record page](docs/screenshots/record-page.png) | ![Sounds page](docs/screenshots/sounds-page-detail.png) |

| Shadowing — Active Listen | Shadowing — Duet results |
|---|---|
| ![Shadowing Active Listen pass](docs/screenshots/shadowing-active-listen.png) | ![Shadowing Duet results](docs/screenshots/shadowing-duet-results.png) |

| Lessons | Progress |
|---|---|
| ![Lessons page](docs/screenshots/lessons-page.png) | ![Progress page](docs/screenshots/progress-page.png) |

*Not yet captured: the Feedback Dashboard (color-coded annotated passage + ranked issue list) — the single highest-value shot still missing. More screens (History, Practice, Profile, Shadow-a-Video mode, the full Sounds table) are in `docs/screenshots/`.*

## How it works

1. **Record** a passage — a randomly-selected built-in prompt paragraph, your own custom text, or free talk with no script — in the browser. Analysis starts automatically the moment you stop recording.
2. The backend converts the audio to WAV, transcribes it with **faster-whisper**, then runs a **local phoneme-recognition model** (Hugging Face `transformers`, IPA output) and aligns what you actually said against the phonemes you were expected to say. This is what catches specific, nameable issues like W/V confusion, TH substitution, American R, T-flap, and target vowel quality.
3. A separate **prosody pass** (`praat-parselmouth`, the Python bindings for the Praat speech-analysis software) measures rhythm (via nPVI, a standard stress-timed vs. syllable-timed rhythm metric), speaking rate, pause ratio, and pitch variation — the things that make speech sound natural or not, independent of any single word.
4. Both feed the **Feedback Dashboard**: your full passage color-coded word by word (green = no issue detected, red → orange → amber = worst → least-bad), a ranked issue list explaining *why* the score is what it is (including whole-passage rhythm/pacing issues that don't map to any one word), a daily **Practice** generator built from your weakest categories, weekly **Progress** charts, and — after 20 recordings — a personal **Accent Profile** with a recurring-problem-words list built from your entire history.
5. On any flagged word, you can hear it two ways: a synthesized **correct** pronunciation, and a clip of **your own recording** clipped to just that word — a genuine side-by-side comparison, not two synthesized versions.

An optional local **Ollama** instance can rephrase feedback into more natural-sounding language; the app is fully functional without it, using built-in templates as the guaranteed baseline.

## Beyond scoring: learn the sounds themselves

- **Sounds page** — the complete American English phoneme inventory (not just the categories you're scored on): a visual IPA vowel chart, a consonant place/manner table, and real vocal-tract cross-section diagrams that crossfade from a resting pose when you click "Listen." Clicking a sound doesn't just play a word containing it — the backend locates that exact phoneme's audio *within* a correctly-pronounced real word (using the same phoneme recognizer built for scoring) and clips out just that sound, since no TTS engine can say a bare consonant on its own.
- **Lessons page** — a full walk-through of every tracked sound, in either a fixed pedagogical order or "my weaknesses first" (built from your own recording history). Every lesson is open to drill freely; a 3-in-a-row streak marks it mastered, and — when a drill doesn't pass — the exact issue that tripped the pass/fail check is shown inline, not just a pass/fail message.
- **Listen everywhere** — every prompt, practice sentence, and example word has a 🔊 button, backed by **Piper TTS** by default (loads and synthesizes in under a second, so "Listen" always works with zero setup). If a local **VibeVoice** server happens to be running (a separate project, not included), it's used automatically instead for a more expressive, reference-voice-conditioned voice.
- **Animated mouth diagram** — whenever synthesized audio plays on the Sounds page, **Rhubarb Lip Sync** analyzes it and the mouth diagram animates through the real timestamped viseme sequence instead of sitting static.
- **Shadowing** — a guided "Role-Play" method (Active Listen → Under-Talk → Duet) against a passage read by Piper at a natural, non-rushed pace: a live pitch chart draws in real time and words are bolded by *real* acoustic stress (actual pitch peaks from the audio, not a text heuristic), so you can see and hear which syllables should be punched vs. swallowed. The Duet pass records you speaking along and compares your pitch contour against the reference. A second mode lets you shadow a real YouTube speaker or your own camera footage directly.

## Tech stack

**Backend**: Python, FastAPI, SQLAlchemy 2.0, SQLite, Pydantic v2, `faster-whisper`, Hugging Face `transformers`, `praat-parselmouth`, `g2p_en`.
**Frontend**: React, TypeScript, Vite, Tailwind CSS, React Router, TanStack Query, Axios.
**Local voice/animation**: Piper TTS, Rhubarb Lip Sync (both bundled as separate subprocesses, never imported into the Python code — see [Third-party tools & citations](#third-party-tools--citations)).

## Prerequisites

- **Python 3.12+** and **Node.js** (built/tested with Python 3.12.10, Node v24.16.0)
- **ffmpeg** on your `PATH` — verify with `ffmpeg -version`
- ~2GB free disk space for first-run model downloads (faster-whisper + the phoneme-recognition model, both from Hugging Face, cached after the first download)
- **Piper TTS** and **Rhubarb Lip Sync** binaries, downloaded once (see Setup below) — not committed to this repo since they're large binaries better fetched from their own official releases
- **Optional**: [Ollama](https://ollama.com) with a model pulled (e.g. `ollama pull llama3.2`) for more naturally-phrased coaching text. The app works fully without it.

## Setup

### 1. Download the bundled tools

These aren't committed to git (see [Third-party tools & citations](#third-party-tools--citations) for why and exact sources):

- **Piper TTS**: download a Windows/Linux/macOS release from [rhasspy/piper releases](https://github.com/rhasspy/piper/releases) and extract it to `backend/tools/piper/`. Then download the `en_US-lessac-high` voice files (`.onnx` and `.onnx.json`) from the [Piper voices collection](https://huggingface.co/rhasspy/piper-voices) into `backend/assets/piper-voices/`.
- **Rhubarb Lip Sync**: download a release from [DanielSWolf/rhubarb-lip-sync releases](https://github.com/DanielSWolf/rhubarb-lip-sync/releases), and place `rhubarb.exe` (or the platform equivalent) plus its `res/` resource folder into `backend/tools/`.

The "Listen" feature and mouth animation degrade gracefully without these — Piper missing falls back to the browser's built-in speech synthesis; Rhubarb missing just means the mouth diagram doesn't animate.

### 2. Backend

```bash
cd backend
python -m venv venv
./venv/Scripts/pip install -r requirements.txt   # Windows; use venv/bin/pip on macOS/Linux
copy .env.example .env                            # Windows; `cp` on macOS/Linux
./venv/Scripts/python -m uvicorn app.main:app --reload --port 8000
```

The first recording you analyze triggers a one-time download of the phoneme-recognition model (~1.2GB) — that request will be slow; everything after is fast.

### 3. Frontend

```bash
cd frontend
npm install
copy .env.example .env     # Windows; `cp` on macOS/Linux
npm run dev
```

Open **http://localhost:5173**.

## A Windows-specific gotcha you shouldn't hit again

If you ever recreate the backend venv and see an error like `Blocked import of ... from current working directory for security reasons` coming from `nltk` when a recording reaches the "analyzing" step: this is a false-positive from `nltk`'s CWD-hijack protection triggering because the venv lives inside this project folder (which is also the server's working directory). It's already worked around in `app/config.py` (`NLTK_DISABLE_IMPORT_SECURITY=1`, set before nltk is ever imported) — you shouldn't need to do anything, but if you ever see this error, that's what it is.

## Project status

- **Backend**: fully built — recording upload, WAV conversion, transcription, local phoneme + prosody analysis, practice generator, progress tracking, accent profile, lesson mastery tracking, storage retention (auto-prunes to the most recent 20 recordings), a full-reset endpoint, TTS (Piper + optional VibeVoice) with viseme generation, and phoneme-isolation clipping for the Sounds page.
- **Frontend**: fully built — Record (prompted/custom/free-talk, with a growing randomized prompt pool), Feedback Dashboard (color-coded annotated passage with "hear mine vs. hear it correctly" per flagged word), History, Lessons (fully open, streak-gated mastery), Practice, Sounds (visual charts + animated/crossfading diagrams), Shadowing (guided passage practice with a live pitch chart and real acoustic stress marking, plus a video-shadowing mode), Progress, and Profile (including a full data-reset option).
- **Not yet tuned**: `backend/app/services/phoneme/phone_map.py` (the Indian-English-specific phoneme substitution rules) and `backend/app/services/prosody.py` (rhythm/pitch reference ranges) are a documented first pass grounded in general accent-linguistics knowledge, not calibrated against a large sample of real recordings yet. This is expected and by design, not a bug — the intended next step is recording a batch of real sentences and tuning both files against the results.
- **Deferred (not built)**: minimal-pair drills, IPA breakdown display, and video/mannerism analysis.

## Third-party tools & citations

This project's own code (everything under `backend/app/` and `frontend/src/`) is MIT-licensed — see [`LICENSE`](./LICENSE). It depends on and, where noted, bundles the following. Every citation below was individually re-verified (license, author, and current status) at the time this README was written.

| Component | What it's used for | Author / Maintainer | License | Source |
|---|---|---|---|---|
| **Piper TTS** | Local text-to-speech for every "Listen" button | Michael Hansen (2022) | MIT | [github.com/rhasspy/piper](https://github.com/rhasspy/piper) *(archived; kept on this MIT release deliberately, rather than the actively-maintained [OHF-Voice/piper1-gpl](https://github.com/OHF-Voice/piper1-gpl) fork, which is GPL-licensed)* |
| **`en_US-lessac-high` voice model** | The specific Piper voice used | Trained on the Lessac corpus, Blizzard Challenge 2013 | [Blizzard 2013 Lessac license](https://www.cstr.ed.ac.uk/projects/blizzard/2013/lessac_blizzard2013/license.html) | [huggingface.co/rhasspy/piper-voices](https://huggingface.co/rhasspy/piper-voices) |
| **Rhubarb Lip Sync** | Generates mouth-shape (viseme) timelines from synthesized audio | Daniel Wolf (2015-2016) | MIT (its own bundled third-party dependencies — Boost, PocketSphinx, libogg, etc. — are MIT/BSD/similarly permissive; full breakdown in `backend/tools/RHUBARB_LICENSE.md`) | [github.com/DanielSWolf/rhubarb-lip-sync](https://github.com/DanielSWolf/rhubarb-lip-sync) |
| **Sagittal vocal-tract diagrams** | Real anatomical cross-section illustrations on the Sounds page | Richard Wright & Dan McCloy, University of Washington Linguistics (2011) | CC0 1.0 (Public Domain Dedication) — no attribution legally required, credited here anyway | [Wikimedia Commons: Category:Sagittal sections](https://commons.wikimedia.org/wiki/Category:Sagittal_sections) — see `backend/assets/sagittal/ATTRIBUTION.md` |
| **Phoneme recognition model** | Converts recorded audio into a timestamped IPA phoneme sequence | Vitou Phy — fine-tuned from Facebook AI's `wav2vec2-xls-r-300m` on the TIMIT corpus | Apache 2.0 | [huggingface.co/vitouphy/wav2vec2-xls-r-300m-timit-phoneme](https://huggingface.co/vitouphy/wav2vec2-xls-r-300m-timit-phoneme) |
| **faster-whisper** | Transcription + word-level timestamps | Guillaume Klein et al., SYSTRAN | MIT | [github.com/SYSTRAN/faster-whisper](https://github.com/SYSTRAN/faster-whisper) |
| **g2p_en** | Expected phoneme lookup from prompt text (via the CMU Pronouncing Dictionary) | Kyubyong Park & Jongseok Kim | Apache 2.0 | [github.com/Kyubyong/g2p](https://github.com/Kyubyong/g2p) |
| **praat-parselmouth** | Python bindings to Praat, used for the prosody (rhythm/pitch/pause) analysis | Yannick Jadoul | GPLv3+ | [pypi.org/project/praat-parselmouth](https://pypi.org/project/praat-parselmouth/) |

Piper and Rhubarb are invoked as separate local subprocesses — never imported into this project's own Python code — which keeps their licenses cleanly independent of this repository's own MIT license. Their binaries/models aren't committed to this repo (see `.gitignore`); download them from the official sources linked above, per the [Setup](#setup) instructions. Their license files, where bundled locally after download, live in `backend/tools/PIPER_LICENSE.md` and `backend/tools/RHUBARB_LICENSE.md`.

## Everyday use

Once both servers are running, leave them running in the background while you practice. Each recording is analyzed in the background; the UI polls and updates automatically once it's done.
