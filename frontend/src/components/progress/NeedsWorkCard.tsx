import type { NeedsWorkEntry } from "../../api/types";

interface NeedsWorkCardProps {
  entry: NeedsWorkEntry | null;
}

export function NeedsWorkCard({ entry }: NeedsWorkCardProps) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
      <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
        Needs work
      </h3>
      {entry ? (
        <p className="mt-2 text-lg font-medium text-slate-900">
          {entry.display_name}{" "}
          <span className="text-amber-600">{Math.round(entry.avg_score)}%</span>
        </p>
      ) : (
        <p className="mt-2 text-sm text-slate-500">Not enough data yet.</p>
      )}
    </div>
  );
}
