interface BeforeAfterCompareProps {
  scoreBefore: number | null;
  scoreAfter: number | null;
}

/** Simple before/after score comparison shown after logging a practice session. */
export function BeforeAfterCompare({
  scoreBefore,
  scoreAfter,
}: BeforeAfterCompareProps) {
  const delta =
    scoreBefore !== null && scoreAfter !== null ? scoreAfter - scoreBefore : null;

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
      <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
        Before / After
      </h3>
      <div className="mt-2 flex items-center justify-center gap-6">
        <div className="text-center">
          <p className="text-xs text-slate-500">Before</p>
          <p className="text-2xl font-bold text-slate-700">
            {scoreBefore !== null ? Math.round(scoreBefore) : "—"}
          </p>
        </div>
        <div className="text-center">
          <p className="text-xs text-slate-500">After</p>
          <p className="text-2xl font-bold text-slate-700">
            {scoreAfter !== null ? Math.round(scoreAfter) : "—"}
          </p>
        </div>
        {delta !== null && (
          <div className="text-center">
            <p className="text-xs text-slate-500">Change</p>
            <p
              className={`text-2xl font-bold ${
                delta >= 0 ? "text-emerald-600" : "text-red-600"
              }`}
            >
              {delta >= 0 ? "+" : ""}
              {Math.round(delta)}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
