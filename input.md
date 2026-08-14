# Personal American Accent Coach - MVP Build Plan

## Goal

Build a local-first AI speech coaching application that helps me reduce my Indian (Hyderabad) English accent features and move toward General American English.

The app should:
- Record my speech
- Analyze my pronunciation
- Identify recurring accent patterns
- Generate targeted exercises
- Track improvement over time

This is a personal training tool, not a commercial SaaS initially.

---

# Core User Flow

## Step 1: Record

User opens app.

User sees:

"Read this sentence naturally"

Example:

"The weather was wonderful when we went to work on Wednesday."

User clicks:

[Start Recording]

Records 30-60 seconds.

Audio saved as WAV.

---

## Step 2: Speech Processing

Pipeline:

Browser
|
| audio.wav
|
FastAPI Backend
|
faster-whisper
|
Transcript + timestamps
|
Audio analysis
|
LLM feedback


---

# Tech Stack

## Frontend

React + TypeScript

Use:
- Vite
- Tailwind CSS
- MediaRecorder API
- Recharts for progress charts

Features:
- Recording UI
- Audio playback
- Feedback dashboard
- Practice page


---

## Backend

Python FastAPI

Responsibilities:

- Receive audio
- Process speech
- Call speech models
- Store results
- Generate feedback


---

## Database

SQLite

Tables:

## recordings

id
date
audio_path
transcript
overall_score


## pronunciation_issues

id
recording_id
word
problem
category
score
recommendation


## practice_history

id
date
exercise
score_before
score_after


---

# Speech Processing

## Phase 1 MVP

Use:

faster-whisper

Purpose:
- transcription
- word timestamps


Install:

pip install faster-whisper


Output:

{
"text": "...",
"words": [
 {
  "word":"water",
  "start":1.2,
  "end":1.5
 }
]
}


---

# Audio Analysis

For MVP:

Use audio input directly with multimodal LLM.

Do NOT rely only on transcript.

The transcript hides accent differences.

Send:

- audio file
- transcript
- target accent = General American English


Prompt:

You are an American English pronunciation coach.

Analyze the speaker's audio.

Identify:

1. Pronunciation differences
2. Indian English influence
3. Vowel differences
4. Consonant differences
5. Sentence rhythm
6. Stress patterns
7. Linking between words
8. Intonation

Return:

JSON only.


Schema:

{
"overall_score":0-100,

"issues":[
 {
  "word":"",
  "category":"",
  "problem":"",
  "american_version":"",
  "practice_words":[],
  "practice_sentence":""
 }
],

"strengths":[],

"next_training_focus":[]
}


---

# Accent Categories To Track

The system should learn recurring issues.

Track:

## Consonants

- W vs V
- TH vs T/D
- American R
- L sound
- T flap

Examples:

water
better
world
three
very


---

## Vowels

Track:

- /æ/ cat, man
- /ɑ/ father
- /ɜr/ work
- /ɔ/ thought
- schwa reduction


---

## Rhythm

Measure:

- stressed vs unstressed syllables
- speaking speed
- pauses
- word linking


---

## Intonation

Track:

- pitch variation
- sentence endings
- emphasis


---

# Feedback UI

Dashboard:

## Overall Score

American English Similarity

72/100


## Top Issues

Example:


### 1. W Sound

Score:
55%

Problem:

"W sounds closer to V"

Practice:

water
wonder
world


### 2. TH Sound

Score:
62%

Problem:

Tongue position too far back.

Practice:

think
three
through


---

# Daily Training Mode


Generate:

"Today's 10 minute practice"


Based on lowest scores.


Example:


Warmup:

W sounds

Repeat:

water
wonder
winter
world


Sentence:

"We went to Washington last Wednesday."


Record again.


Compare.


---

# Progress Tracking


Show:

Weekly graph:

Pronunciation score

Week 1: 65
Week 2: 71
Week 3: 78


Show:

Most improved:

TH +18%

Needs work:

Sentence rhythm


---

# Phase 2 Enhancements

After MVP works:

## Add WhisperX

Purpose:

- forced alignment
- phoneme timing


## Add GOPT

Purpose:

phoneme-level pronunciation scoring


## Add local models

Support:

- Whisper.cpp
- Ollama


## Add Personal Accent Profile

After 20 recordings:

Generate:

"My Accent Profile"

Example:

Strengths:
- Vocabulary
- Fluency
- Grammar

Weaknesses:
- W/V confusion
- flat intonation
- vowel reduction


---

# Development Order

## Day 1 Morning

Setup:

- React app
- FastAPI
- SQLite
- Recording


## Day 1 Afternoon

Implement:

- Audio upload
- Whisper transcription
- Basic GPT analysis


## Day 1 Evening

Build:

- Feedback dashboard


---

## Day 2 Morning

Add:

- Practice generator
- History tracking


## Day 2 Afternoon

Improve:

- UI
- Charts
- Personal profile


## Day 2 Evening

Testing:

Record 20 examples.

Tune prompts.

---

# Success Criteria

MVP is successful if:

After 2 weeks of use:

1. App identifies my repeated accent patterns.
2. Practice sentences target my weaknesses.
3. I can see measurable improvement.
4. I know exactly what to practice daily.

---

# Important Constraints

Do not build:

- voice cloning
- accent conversion
- chatbot
- social features

Focus only on:

Measure -> Correct -> Repeat -> Improve