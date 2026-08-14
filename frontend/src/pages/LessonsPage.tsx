import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { PageContainer } from "../components/layout/PageContainer";
import { AudioRecorder } from "../components/recording/AudioRecorder";
import { IssueCard } from "../components/feedback/IssueCard";
import { useSpeak } from "../hooks/useSpeak";
import { useRecordingPolling } from "../hooks/useRecordingPolling";
import { uploadRecording } from "../api/recordings";
import { getSounds, type SoundEntry } from "../api/sounds";
import { getLessonProgress, getMasteryStreak, getPersonalizedOrder } from "../api/lessons";
import {
  FIXED_ORDER,
  getLessonHowTo,
  getSavedTrack,
  saveTrack,
  type LessonTrack,
} from "../lib/lessons";
import type { LessonProgressEntry } from "../api/types";

type RowState = {
  category: string;
  displayName: string;
  progress: LessonProgressEntry | undefined;
  mastered: boolean;
  unlocked: boolean;
};

export function LessonsPage() {
  const [track, setTrack] = useState<LessonTrack>(() => getSavedTrack());
  const [expanded, setExpanded] = useState<string | null>(null);
  const [activeAttemptId, setActiveAttemptId] = useState<number | null>(null);
  const [attemptCategory, setAttemptCategory] = useState<string | null>(null);
  const queryClient = useQueryClient();
  const { speak, isLoading: isSpeaking } = useSpeak();

  const { data: progress } = useQuery({
    queryKey: ["lesson-progress"],
    queryFn: getLessonProgress,
  });
  const { data: personalizedOrder } = useQuery({
    queryKey: ["lesson-personalized-order"],
    queryFn: getPersonalizedOrder,
    enabled: track === "personalized",
  });
  const { data: streakRequired = 3 } = useQuery({
    queryKey: ["lesson-mastery-streak"],
    queryFn: getMasteryStreak,
  });
  const { data: soundGroups } = useQuery({ queryKey: ["sounds"], queryFn: getSounds });

  const attempt = useRecordingPolling(activeAttemptId ?? undefined);
  const attemptDone = attempt.data?.status === "completed" || attempt.data?.status === "failed";

  useEffect(() => {
    if (attemptDone) {
      queryClient.invalidateQueries({ queryKey: ["lesson-progress"] });
    }
  }, [attemptDone, queryClient]);

  function changeTrack(next: LessonTrack) {
    setTrack(next);
    saveTrack(next);
    setExpanded(null);
  }

  const order = track === "personalized" && personalizedOrder ? personalizedOrder : FIXED_ORDER;
  const progressByCategory = new Map((progress ?? []).map((p) => [p.category, p]));
  const soundsByCategory = new Map<string, SoundEntry>(
    (soundGroups ?? []).flatMap((g) => g.sounds).map((s) => [s.category, s])
  );

  // Every lesson is freely accessible regardless of mastery progress on
  // earlier ones - `mastered`/streak tracking is still shown per lesson, it
  // just no longer gates access to the rest.
  const rows: RowState[] = order.map((category) => {
    const p = progressByCategory.get(category);
    const mastered = p?.mastered ?? false;
    return {
      category,
      displayName: p?.display_name ?? soundsByCategory.get(category)?.display_name ?? category,
      progress: p,
      mastered,
      unlocked: true,
    };
  });

  async function submitAttempt(category: string, promptSentence: string, blob: Blob) {
    setAttemptCategory(category);
    const response = await uploadRecording(blob, promptSentence, "lesson.webm", category);
    setActiveAttemptId(response.id);
  }

  const attemptProgress = attemptCategory ? progressByCategory.get(attemptCategory) : undefined;

  return (
    <PageContainer>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Lessons</h1>
          <p className="mt-1 text-slate-500">
            A structured path instead of just a diagnosis — every lesson is open, so drill
            whatever you feel like. Prove you've got a sound {streakRequired} times in a row to
            mark it mastered.
          </p>
        </div>

        <div className="flex justify-center gap-2 text-sm">
          {(
            [
              ["fixed", "Fixed order"],
              ["personalized", "My weaknesses first"],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => changeTrack(value)}
              className={`rounded-full px-3 py-1 font-medium transition-colors ${
                track === value
                  ? "bg-indigo-600 text-white"
                  : "border border-slate-300 text-slate-600 hover:bg-slate-100"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="space-y-2">
          {rows.map((row) => {
            const isExpanded = expanded === row.category;
            const sound = soundsByCategory.get(row.category);
            const howTo = getLessonHowTo(row.category);
            const streak = row.progress?.consecutive_pass_count ?? 0;

            return (
              <div
                key={row.category}
                className={`rounded-lg border bg-white shadow-sm ${
                  row.mastered
                    ? "border-emerald-200"
                    : row.unlocked
                      ? "border-indigo-200"
                      : "border-slate-200 opacity-60"
                }`}
              >
                <button
                  type="button"
                  disabled={!row.unlocked}
                  onClick={() => setExpanded(isExpanded ? null : row.category)}
                  className="flex w-full items-center justify-between gap-3 p-4 text-left disabled:cursor-not-allowed"
                >
                  <span className="flex items-center gap-2 font-medium text-slate-900">
                    {row.mastered ? "✅" : row.unlocked ? "🎯" : "🔒"} {row.displayName}
                  </span>
                  <span className="text-sm text-slate-500">
                    {row.mastered
                      ? "Mastered"
                      : row.unlocked
                        ? `${streak}/${streakRequired} to master`
                        : "Locked"}
                  </span>
                </button>

                {isExpanded && row.unlocked && (
                  <div className="border-t border-slate-100 p-4">
                    {howTo && <p className="text-sm text-slate-700">{howTo}</p>}

                    {sound && sound.practice_words.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {sound.practice_words.map((word) => (
                          <button
                            key={word}
                            type="button"
                            onClick={() => speak(word)}
                            disabled={isSpeaking}
                            className="rounded-full border border-slate-300 px-2.5 py-1 text-sm text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                          >
                            🔊 {word}
                          </button>
                        ))}
                      </div>
                    )}

                    {sound?.practice_sentence && (
                      <div className="mt-3 rounded-md bg-slate-50 p-3">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-sm font-medium text-slate-700">Drill sentence</p>
                          <button
                            type="button"
                            onClick={() => speak(sound.practice_sentence!)}
                            disabled={isSpeaking}
                            className="rounded-full border border-slate-300 px-2 py-0.5 text-xs font-medium text-slate-600 hover:bg-slate-100 disabled:opacity-50"
                          >
                            🔊 Listen
                          </button>
                        </div>
                        <p className="mt-1 italic text-slate-800">"{sound.practice_sentence}"</p>

                        <div className="mt-3">
                          <AudioRecorder
                            onRecordingComplete={(blob) =>
                              submitAttempt(row.category, sound.practice_sentence!, blob)
                            }
                          >
                            {() => null}
                          </AudioRecorder>
                        </div>

                        {attemptCategory === row.category && activeAttemptId && (
                          <div className="mt-3 rounded-md border border-slate-200 p-3 text-sm">
                            {!attemptDone && <p className="text-slate-500">Checking your attempt…</p>}
                            {attemptDone && attempt.data?.status === "failed" && (
                              <p className="text-red-600">
                                Analysis failed: {attempt.data.error_message}
                              </p>
                            )}
                            {attemptDone && attempt.data?.status === "completed" && (
                              <>
                                <p
                                  className={
                                    attemptProgress?.mastered
                                      ? "font-medium text-emerald-600"
                                      : (attemptProgress?.consecutive_pass_count ?? 0) > 0
                                        ? "font-medium text-emerald-600"
                                        : "font-medium text-amber-600"
                                  }
                                >
                                  {attemptProgress?.mastered
                                    ? `Mastered! ${row.displayName} is locked in — next lesson unlocked.`
                                    : (attemptProgress?.consecutive_pass_count ?? 0) > 0
                                      ? `Nice — ${attemptProgress?.consecutive_pass_count}/${streakRequired}. Keep going.`
                                      : "Not quite — that attempt didn't clear the bar. Streak reset, try again."}
                                </p>

                                {(() => {
                                  const categoryIssues = (attempt.data?.issues ?? [])
                                    .filter((i) => i.category === row.category)
                                    .sort((a, b) => a.severity_score - b.severity_score);
                                  if (categoryIssues.length === 0) return null;
                                  return (
                                    <div className="mt-3 space-y-2">
                                      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                                        What tripped the pass/fail check (score must be ≥ 75)
                                      </p>
                                      {categoryIssues.map((issue, i) => (
                                        <IssueCard key={issue.id} issue={issue} rank={i + 1} />
                                      ))}
                                    </div>
                                  );
                                })()}
                              </>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </PageContainer>
  );
}
