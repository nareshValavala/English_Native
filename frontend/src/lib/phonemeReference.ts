/**
 * The full General American English phoneme inventory — every vowel,
 * diphthong, and consonant, not just the ~17 categories this app scores
 * pronunciation against. This is standard, well-established phonetics
 * classification (place/manner of articulation for consonants, height/
 * backness/rounding for vowels) used to drive the visual IPA vowel chart
 * and consonant table on the Sounds page.
 *
 * `trackedCategory`, when present, links a phoneme back to the category
 * code this app actually scores (`app.services.categories.CATEGORIES` on
 * the backend) — used to highlight "this is one you're being measured on"
 * within the otherwise-complete reference.
 *
 * `isolated` is a plain-English spelling fed to TTS to approximate the
 * sound in isolation (e.g. "puh" for /p/, "ee" for /i/) — TTS engines read
 * real text, not raw IPA symbols, so a bare "/p/" wouldn't be pronounced
 * correctly. This is the standard phonics-teaching convention (consonant +
 * light schwa, near-isolated vowel spellings), not a perfect acoustic
 * isolation — flagged in the UI as an approximation.
 *
 * `sagittalImage`, when present, names a real vocal-tract cross-section SVG
 * served from `GET /api/sagittal/{sagittalImage}` (backend/assets/sagittal/,
 * CC0 diagrams by Richard Wright & Dan McCloy, UW Linguistics — see
 * ATTRIBUTION.md there). Shown as the primary reference image instead of
 * this project's own schematic MouthDiagram when available; MouthDiagram
 * still renders alongside it (or alone, for sounds with no real diagram)
 * since it's the one that animates during "Listen" playback.
 */

export type VowelHeight = "close" | "near-close" | "mid" | "open-mid" | "near-open" | "open";
export type Backness = "front" | "central" | "back";
export type Place =
  | "bilabial"
  | "labiodental"
  | "dental"
  | "alveolar"
  | "post-alveolar"
  | "palatal"
  | "velar"
  | "glottal";
export type Manner = "stop" | "nasal" | "fricative" | "affricate" | "approximant" | "lateral approximant";

export interface Vowel {
  ipa: string;
  arpabet: string;
  isolated: string;
  examples: string[];
  height: VowelHeight;
  backness: Backness;
  rounded: boolean;
  note?: string;
  trackedCategory?: string;
  sagittalImage?: string;
}

export interface Diphthong {
  ipa: string;
  arpabet: string;
  isolated: string;
  examples: string[];
  glide: string; // e.g. "ɑ → ɪ" for a plain-English "starts here, glides to here" cue
  note?: string;
}

export interface Consonant {
  ipa: string;
  arpabet: string;
  isolated: string;
  examples: string[];
  place: Place;
  manner: Manner;
  voiced: boolean;
  note?: string;
  trackedCategory?: string;
  sagittalImage?: string;
}

export const VOWELS: Vowel[] = [
  { ipa: "i", arpabet: "IY", isolated: "ee", examples: ["fleece", "see"], height: "close", backness: "front", rounded: false, sagittalImage: "iy.svg" },
  { ipa: "ɪ", arpabet: "IH", isolated: "ih", examples: ["kit", "sit"], height: "near-close", backness: "front", rounded: false, sagittalImage: "ih.svg" },
  { ipa: "ɛ", arpabet: "EH", isolated: "eh", examples: ["dress", "bed"], height: "open-mid", backness: "front", rounded: false, sagittalImage: "eh.svg" },
  {
    ipa: "æ",
    arpabet: "AE",
    isolated: "cat",
    examples: ["trap", "cat", "man"],
    height: "near-open",
    backness: "front",
    rounded: false,
    note: "Jaw drops further than for /ɛ/; tongue stays low and front — a common substitute for this is /ɛ/ or /a/.",
    trackedCategory: "vowel_ae",
    sagittalImage: "ae.svg",
  },
  { ipa: "u", arpabet: "UW", isolated: "oo", examples: ["goose", "blue"], height: "close", backness: "back", rounded: true, sagittalImage: "uw.svg" },
  { ipa: "ʊ", arpabet: "UH", isolated: "foot", examples: ["foot", "book"], height: "near-close", backness: "back", rounded: true, sagittalImage: "uh.svg" },
  {
    ipa: "ɔ",
    arpabet: "AO",
    isolated: "aw",
    examples: ["thought", "law"],
    height: "open-mid",
    backness: "back",
    rounded: true,
    note: "Lips rounded, tongue low-back — many American speakers merge this toward /ɑ/ (the 'cot-caught' merger), so hearing a clean distinction varies even among native speakers.",
    trackedCategory: "vowel_thought",
  },
  {
    ipa: "ɑ",
    arpabet: "AA",
    isolated: "ah",
    examples: ["father", "palm"],
    height: "open",
    backness: "back",
    rounded: false,
    note: "Mouth wide open, tongue low and back, lips relaxed (not rounded) — distinct from the rounded /ɔ/.",
    trackedCategory: "vowel_alpha",
    sagittalImage: "aa.svg",
  },
  { ipa: "ʌ", arpabet: "AH", isolated: "cup", examples: ["strut", "cup"], height: "open-mid", backness: "central", rounded: false },
  {
    ipa: "ɜr",
    arpabet: "ER",
    isolated: "work",
    examples: ["nurse", "work"],
    height: "mid",
    backness: "central",
    rounded: false,
    note: "The tongue curls/bunches for the American 'r' color while staying central — this is the rhotic vowel, distinct from a plain schwa.",
    trackedCategory: "vowel_er",
  },
  {
    ipa: "ə",
    arpabet: "AX",
    isolated: "uh",
    examples: ["about", "sofa", "camera"],
    height: "mid",
    backness: "central",
    rounded: false,
    note: "The relaxed, unstressed 'schwa' — nearly every unstressed syllable in American English reduces toward this rather than keeping its full vowel quality.",
    trackedCategory: "schwa",
  },
];

export const DIPHTHONGS: Diphthong[] = [
  { ipa: "eɪ", arpabet: "EY", isolated: "ay", examples: ["face", "day"], glide: "ɛ → ɪ" },
  { ipa: "oʊ", arpabet: "OW", isolated: "oh", examples: ["goat", "go"], glide: "o → ʊ" },
  { ipa: "aɪ", arpabet: "AY", isolated: "eye", examples: ["price", "my"], glide: "ɑ → ɪ" },
  { ipa: "aʊ", arpabet: "AW", isolated: "ow", examples: ["mouth", "now"], glide: "ɑ → ʊ" },
  { ipa: "ɔɪ", arpabet: "OY", isolated: "oy", examples: ["choice", "boy"], glide: "ɔ → ɪ" },
];

const HEIGHT_NORM: Record<VowelHeight, number> = {
  close: 0,
  "near-close": 0.2,
  mid: 0.5,
  "open-mid": 0.65,
  "near-open": 0.85,
  open: 1,
};
const BACKNESS_NORM: Record<Backness, number> = { front: 0, central: 0.5, back: 1 };
const PLACE_FRONT_BACK: Record<Place, number> = {
  bilabial: 0.05,
  labiodental: 0.1,
  dental: 0.15,
  alveolar: 0.25,
  "post-alveolar": 0.35,
  palatal: 0.5,
  velar: 0.75,
  glottal: 0.95,
};
const MANNER_HEIGHT: Record<Manner, number> = {
  stop: 0.1,
  nasal: 0.1,
  fricative: 0.2,
  affricate: 0.15,
  approximant: 0.45,
  "lateral approximant": 0.4,
};

/** Normalized (0-1) tongue position + lip shape for MouthDiagram, derived
 * from a vowel's real height/backness/rounding classification. */
export function vowelArticulation(v: Vowel) {
  return {
    tongueFrontBack: BACKNESS_NORM[v.backness],
    tongueHeight: HEIGHT_NORM[v.height],
    lipShape: v.rounded ? ("rounded" as const) : v.backness === "front" ? ("spread" as const) : ("neutral" as const),
  };
}

/** Same, derived from a consonant's place/manner/voicing. Place of
 * articulation maps directly to front↔back tongue position; manner
 * approximates how close the tongue gets to the roof (full closure for
 * stops/nasals, more open for approximants). */
export function consonantArticulation(c: Consonant) {
  const lipShape: "rounded" | "closed" | "neutral" =
    c.ipa === "w" ? "rounded" : c.place === "bilabial" ? "closed" : "neutral";
  return {
    tongueFrontBack: PLACE_FRONT_BACK[c.place],
    tongueHeight: MANNER_HEIGHT[c.manner],
    lipShape,
  };
}

export const CONSONANTS: Consonant[] = [
  { ipa: "p", arpabet: "P", isolated: "pea", examples: ["pea", "cup"], place: "bilabial", manner: "stop", voiced: false, sagittalImage: "p.svg" },
  { ipa: "b", arpabet: "B", isolated: "bee", examples: ["bee", "cub"], place: "bilabial", manner: "stop", voiced: true, sagittalImage: "b.svg" },
  { ipa: "t", arpabet: "T", isolated: "tea", examples: ["tea", "cat"], place: "alveolar", manner: "stop", voiced: false, sagittalImage: "t.svg" },
  { ipa: "d", arpabet: "D", isolated: "duh", examples: ["dee", "cad"], place: "alveolar", manner: "stop", voiced: true, sagittalImage: "d.svg" },
  { ipa: "k", arpabet: "K", isolated: "key", examples: ["key", "back"], place: "velar", manner: "stop", voiced: false, sagittalImage: "k.svg" },
  { ipa: "g", arpabet: "G", isolated: "go", examples: ["go", "bag"], place: "velar", manner: "stop", voiced: true, sagittalImage: "g.svg" },
  { ipa: "m", arpabet: "M", isolated: "me", examples: ["me", "cam"], place: "bilabial", manner: "nasal", voiced: true, sagittalImage: "m.svg" },
  { ipa: "n", arpabet: "N", isolated: "no", examples: ["no", "can"], place: "alveolar", manner: "nasal", voiced: true, sagittalImage: "n.svg" },
  { ipa: "ŋ", arpabet: "NG", isolated: "sing", examples: ["sing", "long"], place: "velar", manner: "nasal", voiced: true, sagittalImage: "ng.svg" },
  { ipa: "f", arpabet: "F", isolated: "fee", examples: ["fee", "off"], place: "labiodental", manner: "fricative", voiced: false, sagittalImage: "f.svg" },
  {
    ipa: "v",
    arpabet: "V",
    isolated: "very",
    examples: ["vee", "of", "very"],
    place: "labiodental",
    manner: "fricative",
    voiced: true,
    note: "Bottom lip touches the top teeth and buzzes — the lips never fully close or round the way they do for 'w'.",
    trackedCategory: "w_v",
    sagittalImage: "v.svg",
  },
  {
    ipa: "θ",
    arpabet: "TH",
    // "thuh" as a nonsense syllable is out-of-vocabulary for the TTS model
    // and was coming out sounding like "fa" (θ/f are acoustically very
    // close - a known hard case even for human listeners) - a real
    // dictionary word the model actually knows is far more reliable.
    isolated: "think",
    examples: ["think", "three", "through"],
    place: "dental",
    manner: "fricative",
    voiced: false,
    note: "Tongue tip goes between the teeth and air hisses past it — commonly replaced with a 't', 'd', 's', or 'z' stop/sibilant instead.",
    trackedCategory: "th",
    sagittalImage: "th_voiceless.svg",
  },
  {
    ipa: "ð",
    arpabet: "DH",
    isolated: "this",
    examples: ["this", "that", "mother"],
    place: "dental",
    manner: "fricative",
    voiced: true,
    note: "Same tongue-between-teeth position as /θ/, but voiced (buzzing) — as in 'the', 'this', 'that'. English spelling doesn't distinguish this from voiceless /θ/ in isolation, so the audio for both differs now (real words 'think' vs 'this') even though the written approximation used to look identical.",
    trackedCategory: "th",
    sagittalImage: "th_voiced.svg",
  },
  { ipa: "s", arpabet: "S", isolated: "see", examples: ["see", "bus"], place: "alveolar", manner: "fricative", voiced: false, sagittalImage: "s.svg" },
  { ipa: "z", arpabet: "Z", isolated: "zee", examples: ["zee", "buzz"], place: "alveolar", manner: "fricative", voiced: true, sagittalImage: "z.svg" },
  { ipa: "ʃ", arpabet: "SH", isolated: "she", examples: ["she", "wish"], place: "post-alveolar", manner: "fricative", voiced: false, sagittalImage: "sh.svg" },
  // No native English word starts with /ʒ/, so there's no clean onset-only
  // real word available the way there is for other sounds - "measure" (a
  // real word that reliably contains it, just not sound-initial) is safer
  // than the nonsense "zhuh", which is the same failure pattern as the
  // confirmed-broken /ʃ/ "shh" and /θ/,/ð/ "thuh".
  { ipa: "ʒ", arpabet: "ZH", isolated: "measure", examples: ["measure", "vision"], place: "post-alveolar", manner: "fricative", voiced: true, sagittalImage: "zh.svg" },
  { ipa: "h", arpabet: "HH", isolated: "he", examples: ["he", "ahead"], place: "glottal", manner: "fricative", voiced: false },
  { ipa: "tʃ", arpabet: "CH", isolated: "cheese", examples: ["cheese", "watch"], place: "post-alveolar", manner: "affricate", voiced: false },
  { ipa: "dʒ", arpabet: "JH", isolated: "jeep", examples: ["jeep", "budge"], place: "post-alveolar", manner: "affricate", voiced: true },
  {
    ipa: "w",
    arpabet: "W",
    isolated: "we",
    examples: ["we", "water", "wonder"],
    place: "bilabial",
    manner: "approximant",
    voiced: true,
    note: "Round your lips into a tight 'O' — the lips never touch the teeth at all, unlike 'v'.",
    trackedCategory: "w_v",
  },
  { ipa: "j", arpabet: "Y", isolated: "yes", examples: ["yes", "yellow"], place: "palatal", manner: "approximant", voiced: true },
  {
    ipa: "ɹ",
    arpabet: "R",
    isolated: "red",
    examples: ["red", "car", "return"],
    place: "alveolar",
    manner: "approximant",
    voiced: true,
    note: "Tongue tip curls back/bunches without touching the roof of the mouth — no tap or trill, unlike many other languages' 'r'.",
    trackedCategory: "american_r",
    sagittalImage: "r_american.svg",
  },
  {
    ipa: "l",
    arpabet: "L",
    isolated: "light",
    examples: ["light", "little", "well"],
    place: "alveolar",
    manner: "lateral approximant",
    voiced: true,
    note: "Tongue tip touches the ridge behind the top teeth, air flows around the sides — American English also uses a 'dark l' (tongue bunched back) at the end of syllables, e.g. 'well'.",
    trackedCategory: "l_sound",
  },
  {
    ipa: "ɾ",
    arpabet: "T (flap)",
    isolated: "water",
    examples: ["water", "better", "butter"],
    place: "alveolar",
    manner: "stop",
    voiced: true,
    note: "A quick tap of the tongue, almost like a fast 'd' — this is how Americans usually say 't' between two vowels, not a full, released 't'. It only exists between vowels, so there's no meaningful isolated version — listen to it in the example words instead.",
    trackedCategory: "t_flap",
  },
];
