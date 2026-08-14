/**
 * Closed taxonomy of accent/pronunciation issue categories.
 *
 * Mirrors backend/app/services/categories.py exactly (that file is the
 * source of truth — `IssueRead.category` on the wire is always one of these
 * codes, never a display name, so the frontend needs its own copy of the
 * code -> label mapping to render anything readable).
 */
export const CATEGORY_LABELS: Record<string, string> = {
  w_v: "W vs V",
  th: "TH vs T/D",
  american_r: "American R",
  l_sound: "L sound",
  t_flap: "T flap",
  vowel_ae: "Vowel /æ/ (cat, man)",
  vowel_alpha: "Vowel /ɑ/ (father)",
  vowel_er: "Vowel /ɜr/ (work)",
  vowel_thought: "Vowel /ɔ/ (thought)",
  schwa: "Schwa reduction",
  rhythm_stress: "Stressed vs unstressed syllables",
  rhythm_speed: "Speaking speed",
  rhythm_pauses: "Pauses",
  rhythm_linking: "Word linking",
  intonation_pitch: "Pitch variation",
  intonation_ending: "Sentence endings",
  intonation_emphasis: "Emphasis",
};

export function categoryDisplayName(code: string): string {
  return CATEGORY_LABELS[code] ?? code;
}
