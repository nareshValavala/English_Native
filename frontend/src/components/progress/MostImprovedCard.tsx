import type { MostImprovedEntry } from "../../api/types";

interface MostImprovedCardProps {
  entry: MostImprovedEntry | null;
}

export function MostImprovedCard({ entry }: MostImprovedCardProps) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
      <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
        Most improved
      </h3>
      {entry ? (
        <p className="mt-2 text-lg font-medium text-slate-900">
          {entry.display_name}{" "}
          <span className="text-emerald-600">
            {entry.delta >= 0 ? "+" : ""}
            {Math.round(entry.delta)}%
          </span>
        </p>
      ) : (
        <p className="mt-2 text-sm text-slate-500">Not enough data yet.</p>
      )}
    </div>
  );
}
