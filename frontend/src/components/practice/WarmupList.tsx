interface WarmupListProps {
  focusCategories: string[];
  warmupWords: string[];
}

/** "Warmup: W sounds — Repeat: water, wonder, winter, world" style block. */
export function WarmupList({ focusCategories, warmupWords }: WarmupListProps) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
      <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
        Warmup
      </h3>
      {focusCategories.length > 0 && (
        <p className="mt-1 text-base font-medium text-slate-900">
          {focusCategories.join(", ")}
        </p>
      )}
      {warmupWords.length > 0 ? (
        <ul className="mt-3 flex flex-wrap gap-2">
          {warmupWords.map((word) => (
            <li
              key={word}
              className="rounded-full bg-indigo-50 px-3 py-1 text-sm font-medium text-indigo-700"
            >
              {word}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-sm text-slate-500">
          No warmup words yet — record a baseline sample first.
        </p>
      )}
    </div>
  );
}
