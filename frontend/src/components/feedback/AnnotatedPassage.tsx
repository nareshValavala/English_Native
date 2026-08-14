import { useRef, useState } from "react";
import { useSpeak } from "../../hooks/useSpeak";
import { fetchRecordingAudio } from "../../api/recordings";
import type { IssueRead } from "../../api/types";

interface AnnotatedPassageProps {
  /** The passage you were meant to read (or, in Free Talk mode, what you
   * actually said, via the transcript) — rendered word-by-word, colored by
   * how that word scored. */
  text: string;
  /** Only word-level issues (recording-level prosody issues have
   * `word: null` and aren't shown inline — they're already in the Top
   * Issues list below, since they don't belong to one word). */
  issues: IssueRead[];
  /** Recording these issues came from - needed to fetch the user's own
   * audio for a given word's (word_start, word_end) span. */
  recordingId: number;
}

function severityColor(score: number): string {
  if (score < 40) return "bg-red-100 text-red-800 hover:bg-red-200";
  if (score < 55) return "bg-orange-100 text-orange-800 hover:bg-orange-200";
  return "bg-amber-100 text-amber-800 hover:bg-amber-200";
}

function tokenize(text: string): string[] {
  // Keep whitespace/punctuation as their own tokens so the passage
  // reconstructs exactly, but only "word" tokens (containing a letter) are
  // ever matched against issues or made clickable.
  return text.match(/[A-Za-z']+|[^A-Za-z']+/g) ?? [];
}

/**
 * Renders the full passage with per-word severity highlighting (red →
 * orange → amber → unhighlighted "good"), and makes flagged words
 * clickable to hear the correct pronunciation via `useSpeak`.
 *
 * Matching issues to specific word *occurrences* is done by queueing
 * same-text issues in order and consuming them left-to-right as matching
 * words are encountered in `text` — `gop.py` emits issues in the same
 * left-to-right order it scans the passage, so this lines up correctly in
 * the common case. A known simplification: if the backend's word/text
 * ordering ever diverges from the displayed passage (e.g. free-talk
 * transcripts that skip/reorder words relative to prompt text), a repeated
 * word could highlight the wrong occurrence — acceptable for a visual aid,
 * not something the scoring itself depends on.
 *
 * Flagged words offer two distinct playbacks: clicking the word itself
 * plays a synthesized "correct" reference (via `useSpeak`, unchanged from
 * before); a small mic icon next to it plays back that exact word clipped
 * from the user's own recording audio (via `word_start`/`word_end`, when
 * the backend was able to compute them) - a genuine "hear mine vs. hear it
 * correctly" comparison, not two synthesized versions.
 */
export function AnnotatedPassage({ text, issues, recordingId }: AnnotatedPassageProps) {
  const { speak, isLoading: isSpeaking } = useSpeak();
  const [playingIssueId, setPlayingIssueId] = useState<number | null>(null);
  const mineAudioRef = useRef<HTMLAudioElement | null>(null);

  async function playMine(issue: IssueRead) {
    if (issue.word_start == null || issue.word_end == null) return;
    mineAudioRef.current?.pause();
    setPlayingIssueId(issue.id);
    try {
      const blob = await fetchRecordingAudio(recordingId, issue.word_start, issue.word_end);
      const audio = new Audio(URL.createObjectURL(blob));
      mineAudioRef.current = audio;
      const stop = () => {
        if (mineAudioRef.current !== audio) return;
        setPlayingIssueId(null);
      };
      audio.addEventListener("ended", stop);
      audio.addEventListener("pause", stop);
      await audio.play();
    } catch {
      setPlayingIssueId(null);
    }
  }

  const queues = new Map<string, IssueRead[]>();
  for (const issue of issues) {
    if (!issue.word) continue;
    const key = issue.word.toLowerCase();
    const list = queues.get(key) ?? [];
    list.push(issue);
    queues.set(key, list);
  }

  const tokens = tokenize(text);

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-5 leading-relaxed shadow-sm">
      {tokens.map((token, i) => {
        const isWord = /[A-Za-z]/.test(token);
        if (!isWord) return <span key={i}>{token}</span>;

        const key = token.toLowerCase();
        const queue = queues.get(key);
        const issue = queue?.shift();

        if (!issue) {
          return (
            <span
              key={i}
              title="No pronunciation issue detected for this word"
              className="rounded px-0.5 font-medium bg-emerald-50 text-emerald-800"
            >
              {token}
            </span>
          );
        }

        const hasMyAudio = issue.word_start != null && issue.word_end != null;
        const isPlayingMine = playingIssueId === issue.id;

        return (
          <span key={i} className="inline-flex items-baseline">
            <button
              type="button"
              onClick={() => speak(token)}
              disabled={isSpeaking}
              title={`${issue.problem} (score ${Math.round(issue.severity_score)}%) — click to hear it correctly`}
              className={`rounded px-0.5 font-medium underline decoration-dotted underline-offset-2 transition-colors disabled:opacity-50 ${severityColor(
                issue.severity_score
              )}`}
            >
              {token}
            </button>
            {hasMyAudio && (
              <button
                type="button"
                onClick={() => playMine(issue)}
                disabled={isPlayingMine}
                title="Hear how you said this word"
                className="ml-0.5 text-xs opacity-60 hover:opacity-100 disabled:opacity-100"
              >
                {isPlayingMine ? "🔊" : "🎙️"}
              </button>
            )}
          </span>
        );
      })}
    </div>
  );
}
