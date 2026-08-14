import type { Vowel } from "./phonemeReference";

/**
 * Maps Rhubarb Lip Sync's standard mouth-shape codes (A-X, the de-facto 2D
 * animation "Hanna-Barbera" set — see Rhubarb's README for the canonical
 * descriptions this is transcribed from) to MouthDiagram's articulation
 * props, so the same diagram used for static phoneme reference can also
 * animate along a real timestamped viseme timeline during "Listen"
 * playback.
 */
export interface Articulation {
  tongueFrontBack: number;
  tongueHeight: number;
  lipShape: "rounded" | "spread" | "neutral" | "closed";
}

export const VISEME_ARTICULATION: Record<string, Articulation> = {
  A: { tongueFrontBack: 0.05, tongueHeight: 0.1, lipShape: "closed" }, // P, B, M
  B: { tongueFrontBack: 0.3, tongueHeight: 0.15, lipShape: "spread" }, // most consonants, "EE"
  C: { tongueFrontBack: 0.1, tongueHeight: 0.65, lipShape: "neutral" }, // EH, AE
  D: { tongueFrontBack: 0.55, tongueHeight: 1.0, lipShape: "neutral" }, // AA
  E: { tongueFrontBack: 0.7, tongueHeight: 0.5, lipShape: "rounded" }, // AO, ER
  F: { tongueFrontBack: 0.9, tongueHeight: 0.15, lipShape: "rounded" }, // UW, OW, W
  G: { tongueFrontBack: 0.1, tongueHeight: 0.2, lipShape: "neutral" }, // F, V (labiodental)
  H: { tongueFrontBack: 0.2, tongueHeight: 0.3, lipShape: "neutral" }, // long L
  X: { tongueFrontBack: 0.3, tongueHeight: 0.4, lipShape: "closed" }, // idle/rest
};

export const DEFAULT_ARTICULATION: Articulation = VISEME_ARTICULATION.X;

export interface VisemeCue {
  start: number;
  end: number;
  value: string;
}

/** Finds the cue active at `time` (seconds), if any. */
export function cueAt(cues: VisemeCue[], time: number): VisemeCue | undefined {
  return cues.find((c) => time >= c.start && time < c.end);
}

const HEIGHT_NORM = {
  close: 0,
  "near-close": 0.2,
  mid: 0.5,
  "open-mid": 0.65,
  "near-open": 0.85,
  open: 1,
} as const;
const BACKNESS_NORM = { front: 0, central: 0.5, back: 1 } as const;

/** Nearest vowel to a given (frontBack, height) point — used by the
 * draggable explorer, not the viseme playback path. */
export function nearestVowel(vowels: Vowel[], frontBack: number, height: number): Vowel {
  let best = vowels[0];
  let bestDist = Infinity;
  for (const v of vowels) {
    const dx = BACKNESS_NORM[v.backness] - frontBack;
    const dy = HEIGHT_NORM[v.height] - height;
    const dist = dx * dx + dy * dy;
    if (dist < bestDist) {
      bestDist = dist;
      best = v;
    }
  }
  return best;
}
