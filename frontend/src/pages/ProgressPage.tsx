import { useQuery } from "@tanstack/react-query";
import { getProgressSummary, getWeeklyProgress } from "../api/progress";
import { PageContainer } from "../components/layout/PageContainer";
import { WeeklyScoreChart } from "../components/progress/WeeklyScoreChart";
import { MostImprovedCard } from "../components/progress/MostImprovedCard";
import { NeedsWorkCard } from "../components/progress/NeedsWorkCard";

export function ProgressPage() {
  const {
    data: weeklyPoints,
    isLoading: isWeeklyLoading,
    isError: isWeeklyError,
  } = useQuery({
    queryKey: ["progress-weekly"],
    queryFn: getWeeklyProgress,
  });

  const {
    data: summary,
    isLoading: isSummaryLoading,
    isError: isSummaryError,
  } = useQuery({
    queryKey: ["progress-summary"],
    queryFn: getProgressSummary,
  });

  const isLoading = isWeeklyLoading || isSummaryLoading;
  const isError = isWeeklyError || isSummaryError;

  return (
    <PageContainer>
      <div className="space-y-6">
        <h1 className="text-2xl font-semibold text-slate-900">Progress</h1>

        {isLoading && <p className="text-slate-500">Loading…</p>}
        {isError && (
          <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
            Could not load progress data.
          </p>
        )}

        {weeklyPoints && <WeeklyScoreChart points={weeklyPoints} />}

        {summary && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <MostImprovedCard entry={summary.most_improved} />
            <NeedsWorkCard entry={summary.needs_work} />
          </div>
        )}

        {summary &&
          summary.most_improved === null &&
          summary.needs_work === null && (
            <p className="text-center text-sm text-slate-500">
              Not enough data yet — progress summaries need at least two
              weeks of completed recordings.
            </p>
          )}
      </div>
    </PageContainer>
  );
}
