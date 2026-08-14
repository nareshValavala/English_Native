import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { createPracticeHistory, getTodayPractice } from "../api/practice";
import { getRecordings, uploadRecording } from "../api/recordings";
import { PageContainer } from "../components/layout/PageContainer";
import { WarmupList } from "../components/practice/WarmupList";
import { PracticeSentenceCard } from "../components/practice/PracticeSentenceCard";
import { BeforeAfterCompare } from "../components/practice/BeforeAfterCompare";
import { AudioRecorder } from "../components/recording/AudioRecorder";
import { useRecordingPolling } from "../hooks/useRecordingPolling";

export function PracticePage() {
  const { data: plan, isLoading, isError } = useQuery({
    queryKey: ["practice-today"],
    queryFn: getTodayPractice,
  });

  const { data: recentRecordings } = useQuery({
    queryKey: ["recordings", "recent-for-practice"],
    queryFn: () => getRecordings(0, 1),
  });
  const baselineScore = recentRecordings?.[0]?.overall_score ?? null;

  const [newRecordingId, setNewRecordingId] = useState<number | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [logged, setLogged] = useState(false);
  const [isLogging, setIsLogging] = useState(false);

  const { data: polledRecording } = useRecordingPolling(
    newRecordingId ?? undefined
  );

  async function handleRecordAgain(blob: Blob) {
    if (!plan) return;
    setIsUploading(true);
    setUploadError(null);
    setLogged(false);
    try {
      const response = await uploadRecording(blob, plan.practice_sentence);
      setNewRecordingId(response.id);
    } catch {
      setUploadError("Could not upload the recording. Is the backend running?");
    } finally {
      setIsUploading(false);
    }
  }

  async function handleLogSession() {
    if (!plan || !polledRecording || polledRecording.status !== "completed") return;
    setIsLogging(true);
    try {
      await createPracticeHistory({
        category: plan.focus_categories[0] ?? null,
        exercise: plan.practice_sentence,
        score_before: baselineScore,
        score_after: polledRecording.overall_score ?? null,
        recording_id: polledRecording.id,
      });
      setLogged(true);
    } catch {
      setUploadError("Could not log this practice session.");
    } finally {
      setIsLogging(false);
    }
  }

  return (
    <PageContainer>
      <div className="space-y-6">
        <h1 className="text-2xl font-semibold text-slate-900">
          Today's 10 Minute Practice
        </h1>

        {isLoading && <p className="text-slate-500">Loading…</p>}
        {isError && (
          <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
            Could not load today's practice plan.
          </p>
        )}

        {plan && (
          <>
            <p className="text-sm text-slate-500">
              Based on your last {plan.based_on_recordings} recording
              {plan.based_on_recordings === 1 ? "" : "s"}.
            </p>

            <WarmupList
              focusCategories={plan.focus_categories}
              warmupWords={plan.warmup_words}
            />
            <PracticeSentenceCard sentence={plan.practice_sentence} />

            <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="mb-4 text-center text-sm font-semibold uppercase tracking-wide text-slate-500">
                Record again
              </h2>
              <AudioRecorder>
                {({ blob }) => (
                  <button
                    type="button"
                    onClick={() => handleRecordAgain(blob)}
                    disabled={isUploading}
                    className="rounded-md bg-indigo-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isUploading ? "Uploading…" : "Analyze"}
                  </button>
                )}
              </AudioRecorder>

              {uploadError && (
                <p className="mt-3 rounded-md bg-red-50 px-3 py-2 text-center text-sm text-red-700">
                  {uploadError}
                </p>
              )}

              {polledRecording && polledRecording.status !== "completed" && (
                <p className="mt-4 text-center text-sm text-slate-500">
                  {polledRecording.status === "failed"
                    ? polledRecording.error_message ?? "Analysis failed."
                    : "Processing your new recording…"}
                </p>
              )}

              {polledRecording && polledRecording.status === "completed" && (
                <div className="mt-4 space-y-3">
                  <BeforeAfterCompare
                    scoreBefore={baselineScore}
                    scoreAfter={polledRecording.overall_score}
                  />
                  <div className="text-center">
                    <button
                      type="button"
                      onClick={handleLogSession}
                      disabled={isLogging || logged}
                      className="rounded-md bg-emerald-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {logged
                        ? "Session logged"
                        : isLogging
                          ? "Logging…"
                          : "Log this session"}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </PageContainer>
  );
}
