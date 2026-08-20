import { classifyStress } from "../../lib/stress";
import type { ReferenceWordTiming } from "../../api/types";

interface StressedPassageProps {
  text: string;
  /** Reference word timestamps (from the Piper reading) + the live playback
   * position, if currently playing - together these drive a moving
   * highlight over whichever word is being said right now, karaoke-style.
   * Omit either to show static stress marking only, no live cue. */
  referenceWords?: ReferenceWordTiming[];
  currentTime?: number;
  isLive?: boolean;
}

/**
 * Renders the passage in plain, neutral text - no bold/small stress
 * guessing (that heuristic doesn't always match what Piper's audio actually
 * does acoustically; see LiveReferenceGraph, the real pitch trace, for
 * genuine stress). When `isLive` and timing data are given, still
 * highlights whichever word the reference audio is saying *right now*, so
 * you can follow along in real time while listening/shadowing, the same
 * way caption-highlighting works in karaoke apps - that part is just
 * position-tracking, not a stress claim, so it stays reliable.
 */
export function StressedPassage({ text, referenceWords, currentTime, isLive }: StressedPassageProps) {
  const tokens = classifyStress(text);

  // Index of the last reference word whose start has been reached by
  // currentTime - sticky through inter-word gaps and, critically, through
  // the trailing silence after the last word (Piper's own
  // --sentence_silence padding), so the highlight stays on the last word
  // once playback ends instead of reverting to nothing. Matched by position
  // among word-tokens, since Piper reads the exact passage text with no
  // ad-libbing, so word order lines up even though whisper's own
  // tokenization (punctuation, casing) won't be identical to the passage's
  // raw text.
  let activeWordPosition = -1;
  if (isLive && referenceWords && currentTime !== undefined) {
    for (let idx = 0; idx < referenceWords.length; idx++) {
      if (referenceWords[idx].start > currentTime) break;
      activeWordPosition = idx;
    }
  }

  let wordPosition = -1;

  return (
    <p className="text-lg leading-relaxed">
      {tokens.map((t, i) => {
        if (!t.isWord) return <span key={i}>{t.token}</span>;
        wordPosition += 1;
        const isActive = activeWordPosition >= 0 && wordPosition === activeWordPosition;
        return (
          <span
            key={i}
            className={`rounded text-slate-800 transition-colors ${isActive ? "bg-indigo-200" : ""}`}
          >
            {t.token}
          </span>
        );
      })}
    </p>
  );
}
