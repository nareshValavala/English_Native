interface ScoreGaugeProps {
  score: number | null;
  label?: string;
}

function scoreColor(score: number): string {
  if (score >= 80) return "text-emerald-600";
  if (score >= 60) return "text-amber-600";
  return "text-red-600";
}

/** Simple big-number score display — no heavy gauge library needed. */
export function ScoreGauge({
  score,
  label = "American English Similarity",
}: ScoreGaugeProps) {
  return (
    <div className="flex flex-col items-center gap-1 rounded-lg border border-slate-200 bg-white p-6 text-center shadow-sm">
      <p className="text-sm font-medium uppercase tracking-wide text-slate-500">
        {label}
      </p>
      {score === null ? (
        <p className="text-4xl font-bold text-slate-300">—</p>
      ) : (
        <p className={`text-6xl font-bold ${scoreColor(score)}`}>
          {Math.round(score)}
          <span className="text-2xl text-slate-400">/100</span>
        </p>
      )}
    </div>
  );
}
