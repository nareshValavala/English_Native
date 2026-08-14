import { Link, useParams } from "react-router-dom";
import { PageContainer } from "../components/layout/PageContainer";
import { ScoreGauge } from "../components/feedback/ScoreGauge";
import { IssueList } from "../components/feedback/IssueList";
import { AnnotatedPassage } from "../components/feedback/AnnotatedPassage";
import { useRecordingPolling } from "../hooks/useRecordingPolling";

const PROCESSING_LABELS: Record<string, string> = {
  pending: "Waiting to process…",
  transcribing: "Transcribing…",
  analyzing: "Analyzing…",
};

export function FeedbackDashboardPage() {
  const { id } = useParams<{ id: string }>();
  const { data: recording, isLoading, isError } = useRecordingPolling(id);

  if (isLoading) {
    return (
      <PageContainer>
        <p className="text-center text-slate-500">Loading…</p>
      </PageContainer>
    );
  }

  if (isError || !recording) {
    return (
      <PageContainer>
        <p className="rounded-md bg-red-50 px-3 py-2 text-center text-sm text-red-700">
          Could not load this recording.
        </p>
      </PageContainer>
    );
  }

  const isProcessing = recording.status in PROCESSING_LABELS;

  return (
    <PageContainer>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-semibold text-slate-900">
            Feedback Dashboard
          </h1>
          <div className="flex gap-3 text-sm">
            <Link to="/history" className="text-indigo-600 hover:underline">
              History
            </Link>
            <Link to="/practice" className="text-indigo-600 hover:underline">
              Practice
            </Link>
          </div>
        </div>

        {recording.prompt_text && (
          <p className="text-slate-500">
            Prompt: <span className="italic">"{recording.prompt_text}"</span>
          </p>
        )}

        {isProcessing && (
          <div className="flex flex-col items-center gap-2 rounded-lg border border-slate-200 bg-white p-8 text-center shadow-sm">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600" />
            <p className="font-medium text-slate-700">
              {PROCESSING_LABELS[recording.status] ?? "Processing…"}
            </p>
          </div>
        )}

        {recording.status === "failed" && (
          <div className="rounded-lg border border-red-200 bg-red-50 p-6 text-center">
            <p className="font-medium text-red-700">
              Something went wrong analyzing this recording.
            </p>
            {recording.error_message && (
              <p className="mt-1 text-sm text-red-600">
                {recording.error_message}
              </p>
            )}
            <Link
              to="/"
              className="mt-3 inline-block text-sm font-medium text-indigo-600 hover:underline"
            >
              Try recording again
            </Link>
          </div>
        )}

        {recording.status === "completed" && (
          <>
            <ScoreGauge score={recording.overall_score} />

            {(recording.prompt_text || recording.transcript) && (
              <div>
                <h2 className="mb-3 text-lg font-semibold text-slate-900">
                  Your Passage
                </h2>
                <p className="mb-2 text-sm text-slate-500">
                  Red → orange → amber marks words that scored worst to least-bad — those are the
                  ones to focus practice on. Green marks words with no detected issue. Click a
                  red/orange/amber word to hear it pronounced correctly, or the 🎙️ next to it to
                  hear how you actually said it.
                </p>
                <AnnotatedPassage
                  text={recording.prompt_text || recording.transcript || ""}
                  issues={recording.issues}
                  recordingId={recording.id}
                />
              </div>
            )}

            <div>
              <h2 className="mb-1 text-lg font-semibold text-slate-900">
                Top Issues
              </h2>
              <p className="mb-3 text-sm text-slate-500">
                Your score factors in whole-passage rhythm and pacing too, not just individual
                words — that's why it can look lower than the passage above suggests when only a
                word or two is highlighted. Issues tagged "Whole passage" below are about how the
                whole recording sounded, not any one word.
              </p>
              <IssueList issues={recording.issues} />
            </div>
          </>
        )}
      </div>
    </PageContainer>
  );
}
