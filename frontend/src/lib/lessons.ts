import { VOWELS, CONSONANTS } from "./phonemeReference";

/** Fixed pedagogical order: consonants → vowels → rhythm → intonation,
 * mirroring input.md's own "Accent Categories To Track" grouping. */
export const FIXED_ORDER: string[] = [
  "w_v",
  "th",
  "t_flap",
  "american_r",
  "l_sound",
  "vowel_ae",
  "vowel_alpha",
  "vowel_er",
  "vowel_thought",
  "schwa",
  "rhythm_stress",
  "rhythm_speed",
  "rhythm_pauses",
  "rhythm_linking",
  "intonation_pitch",
  "intonation_ending",
  "intonation_emphasis",
];

/** How-to text for the 7 prosodic categories, which aren't single phonemes
 * so have no entry in phonemeReference.ts's segmental notes. */
const PROSODY_HOWTO: Record<string, string> = {
  rhythm_stress:
    "American English is 'stress-timed' — stressed syllables land at a steady beat while unstressed syllables get shorter and quieter. Try exaggerating the stressed syllable in each word and letting the rest fall away, rather than giving every syllable equal weight.",
  rhythm_speed:
    "Aim for a natural conversational pace — not rushed, not word-by-word. Read the drill sentence at the speed you'd use in a real conversation.",
  rhythm_pauses:
    "Pause at natural phrase boundaries (commas, the end of a clause) rather than mid-phrase or between every word. Try to keep words within a phrase flowing together.",
  rhythm_linking:
    "Run the end of one word into the start of the next when they'd naturally connect (e.g. 'turn it off' sounds like 'turn-it-off', not three separate words). Avoid a hard stop between every word.",
  intonation_pitch:
    "Let your pitch rise and fall across the sentence instead of staying flat — American English uses pitch variation to carry meaning and emphasis.",
  intonation_ending:
    "Statements typically end with a falling pitch; yes/no questions typically end with a rising pitch. Practice noticing and matching that direction.",
  intonation_emphasis:
    "Put extra stress (louder, slightly higher pitch, slightly longer) on the word that carries the most important new information in the sentence.",
};

/** Looks up the "how to produce this sound" text for a lesson category —
 * reuses the articulation notes already written for the tracked segmental
 * sounds in phonemeReference.ts (so it's not duplicated content), falling
 * back to the prosody-specific explanations above for rhythm/intonation. */
export function getLessonHowTo(category: string): string | undefined {
  const fromVowel = VOWELS.find((v) => v.trackedCategory === category)?.note;
  if (fromVowel) return fromVowel;

  const consonantNotes = CONSONANTS.filter((c) => c.trackedCategory === category)
    .map((c) => c.note)
    .filter((n): n is string => Boolean(n));
  if (consonantNotes.length) return consonantNotes.join(" ");

  return PROSODY_HOWTO[category];
}

const TRACK_KEY = "accent-coach:lesson-track";
export type LessonTrack = "fixed" | "personalized";

export function getSavedTrack(): LessonTrack {
  const saved = typeof window !== "undefined" ? window.localStorage.getItem(TRACK_KEY) : null;
  return saved === "personalized" ? "personalized" : "fixed";
}

export function saveTrack(track: LessonTrack): void {
  window.localStorage.setItem(TRACK_KEY, track);
}
