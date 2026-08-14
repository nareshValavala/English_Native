import type { IssueRead } from "../../api/types";
import { IssueCard } from "./IssueCard";

interface IssueListProps {
  issues: IssueRead[];
  /** Cap how many render, worst-first — a long recording can legitimately
   * surface a lot of individually-valid issues, but a wall of 20+ buries the
   * signal. Everything is still persisted/counted for practice & progress
   * aggregation; this only limits what's shown here. */
  maxVisible?: number;
}

/** Ranked issue list, worst (lowest severity_score) first. */
export function IssueList({ issues, maxVisible = 8 }: IssueListProps) {
  if (issues.length === 0) {
    return (
      <p className="rounded-lg border border-slate-200 bg-white p-6 text-center text-slate-500">
        No issues detected — nice work.
      </p>
    );
  }

  const sorted = [...issues].sort(
    (a, b) => a.severity_score - b.severity_score
  );
  const visible = sorted.slice(0, maxVisible);
  const hiddenCount = sorted.length - visible.length;

  return (
    <div className="space-y-3">
      {visible.map((issue, index) => (
        <IssueCard key={issue.id} issue={issue} rank={index + 1} />
      ))}
      {hiddenCount > 0 && (
        <p className="pt-1 text-center text-sm text-slate-500">
          +{hiddenCount} more issue{hiddenCount === 1 ? "" : "s"} not shown — focus on these first.
        </p>
      )}
    </div>
  );
}
