import { ProsodyComparisonChart } from "./ProsodyComparisonChart";
import { shadowingVideoUrl } from "../../api/shadowing";
import type { ShadowingAttemptDetail } from "../../api/types";

interface ShadowingResultsProps {
  attemptId: number;
  attempt: ShadowingAttemptDetail | undefined;
  isDone: boolean;
}

/**
 * Shared result display for both shadowing modes (passage and video) - both
 * end up producing the same shape of data (your recorded video, a
 * reference profile, and your own profile), just built differently: Passage
 * mode's reference is Piper reading the known prompt; Video mode's is Piper
 * reading back what faster-whisper transcribed you saying, computed after
 * the fact (see backend/app/services/shadowing.py's run_analysis). If
 * nothing recognizable was transcribed (silence, or audio too unclear),
 * `passage_text` comes back empty and there's no reference to compare
 * against - that's shown plainly rather than crashing on an empty profile.
 */
export function ShadowingResults({ attemptId, attempt, isDone }: ShadowingResultsProps) {
  if (!isDone) {
    return (
      <p className="rounded-lg border border-slate-200 bg-white p-4 text-center text-slate-500 shadow-sm">
        Analyzing your attempt…
      </p>
    );
  }

  if (attempt?.status === "failed") {
    return (
      <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
        Analysis failed: {attempt.error_message}
      </p>
    );
  }

  if (attempt?.status !== "completed" || !attempt.user_profile) return null;

  const hasReference = attempt.passage_text.trim().length > 0;

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
        <p className="mb-2 text-xs font-medium uppercase tracking-wide text-slate-500">
          Your recording (not analyzed — audio only is scored)
        </p>
        <video src={shadowingVideoUrl(attemptId)} controls className="w-full max-w-xs rounded-lg" />
      </div>

      {!hasReference && (
        <p className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-700">
          Couldn't make out clear speech in this recording, so there's no reference to compare
          against — try again a bit closer to the mic, or louder.
        </p>
      )}

      {hasReference && (
        <>
          <p className="text-sm text-slate-500">
            Compared against Piper reading back <span className="italic">"{attempt.passage_text}"</span>{" "}
            — what our speech-to-text engine understood you to say.
          </p>

          <ProsodyComparisonChart reference={attempt.reference_profile} attempt={attempt.user_profile} />

          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-lg border border-slate-200 bg-white p-4 text-center shadow-sm">
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Rhythm (nPVI)</p>
              <p className="mt-1 text-2xl font-bold text-slate-900">{attempt.user_profile.npvi ?? "—"}</p>
              <p className="text-xs text-slate-400">reference: {attempt.reference_profile.npvi ?? "—"}</p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white p-4 text-center shadow-sm">
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                Pace (syllables/sec)
              </p>
              <p className="mt-1 text-2xl font-bold text-slate-900">{attempt.user_profile.syllable_rate}</p>
              <p className="text-xs text-slate-400">reference: {attempt.reference_profile.syllable_rate}</p>
            </div>
          </div>
          <p className="text-sm text-slate-500">
            Closer numbers to the reference mean your rhythm and pace matched more closely — the
            chart above shows where your pitch tracked (or didn't) the reference's rise and fall.
          </p>
        </>
      )}
    </div>
  );
}
