import type { IssueRead } from "../../api/types";
import { categoryDisplayName } from "../../lib/categories";

interface IssueCardProps {
  issue: IssueRead;
  rank: number;
}

function scoreColor(score: number): string {
  if (score >= 80) return "text-emerald-600";
  if (score >= 60) return "text-amber-600";
  return "text-red-600";
}

function scoreBarColor(score: number): string {
  if (score >= 80) return "bg-emerald-500";
  if (score >= 60) return "bg-amber-500";
  return "bg-red-500";
}

/** One ranked pronunciation issue, e.g. "1. W Sound — Score 55%". */
export function IssueCard({ issue, rank }: IssueCardProps) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <h3 className="font-semibold text-slate-900">
          {rank}. {categoryDisplayName(issue.category)}
          {issue.word ? (
            <span className="ml-2 font-normal text-slate-500">
              ("{issue.word}")
            </span>
          ) : (
            <span
              title="This is about the whole passage's rhythm/pacing, not one word - it won't show as a highlighted word above."
              className="ml-2 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-500"
            >
              Whole passage
            </span>
          )}
        </h3>
        <span
          className={`shrink-0 text-sm font-semibold ${scoreColor(
            issue.severity_score
          )}`}
        >
          Score {Math.round(issue.severity_score)}%
        </span>
      </div>

      <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100">
        <div
          className={`h-full rounded-full transition-all ${scoreBarColor(issue.severity_score)}`}
          style={{ width: `${Math.max(2, Math.min(100, issue.severity_score))}%` }}
        />
      </div>

      <p className="mt-2 text-sm text-slate-700">
        <span className="font-medium text-slate-500">Problem: </span>
        {issue.problem}
      </p>

      {issue.american_version && (
        <p className="mt-1 text-sm text-slate-700">
          <span className="font-medium text-slate-500">Say it like: </span>
          {issue.american_version}
        </p>
      )}

      {issue.practice_words.length > 0 && (
        <p className="mt-1 text-sm text-slate-700">
          <span className="font-medium text-slate-500">Practice: </span>
          {issue.practice_words.join(", ")}
        </p>
      )}

      {issue.practice_sentence && (
        <p className="mt-1 text-sm italic text-slate-600">
          "{issue.practice_sentence}"
        </p>
      )}
    </div>
  );
}
