import { classifyStress } from "../../lib/stress";
import type { ReferenceWordTiming } from "../../api/types";

interface StressedPassageProps {
  text: string;
  /** Reference word timestamps (from the Piper reading) - drives both the
   * bold/small stress marking (paired with stressedPositions) and the live
   * "current word" highlight while playing. */
  referenceWords?: ReferenceWordTiming[];
  /** Per-word real acoustic stress (lib/stress.ts's acousticStressPositions,
   * from actual pitch peaks) - same length/order as referenceWords. Omit to
   * render all words at equal weight (e.g. before the reference has loaded). */
  stressedPositions?: boolean[];
  currentTime?: number;
  isLive?: boolean;
}

/**
 * Renders the passage with content stressed by real acoustic data: bold
 * for words with a genuine pitch peak, small/light for the rest - not the
 * old function-word/content-word text guess, which sometimes didn't match
 * what Piper's audio actually emphasized (see lib/stress.ts's
 * acousticStressPositions doc comment). When `isLive` and timing data are
 * given, also highlights whichever word the reference audio is saying
 * *right now*, layered on top of the bold/small marking, so you can follow
 * along in real time while listening/shadowing.
 */
export function StressedPassage({
  text,
  referenceWords,
  stressedPositions,
  currentTime,
  isLive,
}: StressedPassageProps) {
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
        const isStressed = stressedPositions?.[wordPosition] ?? false;
        return (
          <span
            key={i}
            className={`rounded transition-colors ${isActive ? "bg-indigo-200" : ""} ${
              isStressed ? "font-bold text-slate-900" : "text-sm text-slate-400"
            }`}
          >
            {t.token}
          </span>
        );
      })}
    </p>
  );
}
