import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { getRecordings } from "../api/recordings";
import { PageContainer } from "../components/layout/PageContainer";

const STATUS_LABELS: Record<string, string> = {
  pending: "Pending",
  transcribing: "Transcribing",
  analyzing: "Analyzing",
  completed: "Completed",
  failed: "Failed",
};

function formatDate(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export function HistoryPage() {
  const { data: recordings, isLoading, isError } = useQuery({
    queryKey: ["recordings"],
    queryFn: () => getRecordings(),
  });

  return (
    <PageContainer>
      <div className="space-y-6">
        <h1 className="text-2xl font-semibold text-slate-900">History</h1>

        {isLoading && <p className="text-slate-500">Loading…</p>}
        {isError && (
          <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
            Could not load recording history.
          </p>
        )}

        {recordings && recordings.length === 0 && (
          <p className="rounded-lg border border-slate-200 bg-white p-6 text-center text-slate-500">
            No recordings yet.{" "}
            <Link to="/" className="text-indigo-600 hover:underline">
              Make your first recording
            </Link>
            .
          </p>
        )}

        {recordings && recordings.length > 0 && (
          <div className="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white shadow-sm">
            {recordings.map((recording) => (
              <Link
                key={recording.id}
                to={`/recordings/${recording.id}`}
                className="flex items-center justify-between gap-4 px-4 py-3 hover:bg-slate-50"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-900">
                    {recording.prompt_text ?? "(no prompt)"}
                  </p>
                  <p className="text-xs text-slate-500">
                    {formatDate(recording.created_at)}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-3">
                  <span className="text-xs font-medium text-slate-500">
                    {STATUS_LABELS[recording.status] ?? recording.status}
                  </span>
                  <span className="text-lg font-semibold text-slate-900">
                    {recording.overall_score !== null
                      ? Math.round(recording.overall_score)
                      : "—"}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </PageContainer>
  );
}
