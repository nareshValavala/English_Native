import type { VowelHeight, Backness, Vowel } from "../../lib/phonemeReference";

const HEIGHT_Y: Record<VowelHeight, number> = {
  close: 20,
  "near-close": 60,
  mid: 100,
  "open-mid": 140,
  "near-open": 175,
  open: 210,
};

const BACKNESS_X: Record<Backness, number> = {
  front: 60,
  central: 190,
  back: 320,
};

interface VowelChartProps {
  vowels: Vowel[];
  onSelect: (vowel: Vowel) => void;
  selected?: Vowel | null;
}

/** Standard IPA vowel trapezoid: tongue height (top=close/high, bottom=open/low)
 * on the Y axis, tongue backness (front/central/back) on the X axis — the
 * conventional way vowel articulation is visually represented. */
export function VowelChart({ vowels, onSelect, selected }: VowelChartProps) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
      <svg viewBox="0 0 380 240" className="w-full max-w-md mx-auto">
        {/* Trapezoid outline: narrower at the top (close), wider at the bottom (open) */}
        <polygon
          points="35,15 345,15 380,225 15,225"
          fill="none"
          stroke="#cbd5e1"
          strokeWidth="1.5"
        />
        <text x="190" y="235" textAnchor="middle" className="fill-slate-400 text-[10px]">
          FRONT ← tongue position → BACK
        </text>
        <text
          x="8"
          y="120"
          textAnchor="middle"
          className="fill-slate-400 text-[10px]"
          transform="rotate(-90 8 120)"
        >
          CLOSE ↑ height ↓ OPEN
        </text>

        {vowels.map((v) => {
          const x = BACKNESS_X[v.backness];
          const y = HEIGHT_Y[v.height];
          const isSelected = selected?.ipa === v.ipa;
          return (
            <g
              key={v.ipa}
              onClick={() => onSelect(v)}
              className="cursor-pointer"
              role="button"
              aria-label={`${v.ipa} as in ${v.examples[0]}`}
            >
              <circle
                cx={x}
                cy={y}
                r={isSelected ? 14 : 11}
                className={
                  v.trackedCategory
                    ? isSelected
                      ? "fill-indigo-600"
                      : "fill-indigo-400 hover:fill-indigo-500"
                    : isSelected
                      ? "fill-slate-600"
                      : "fill-slate-300 hover:fill-slate-400"
                }
              />
              <text
                x={x}
                y={y + 4}
                textAnchor="middle"
                className="pointer-events-none select-none fill-white text-[11px] font-semibold"
              >
                {v.ipa}
              </text>
            </g>
          );
        })}
      </svg>
      <p className="mt-2 text-center text-xs text-slate-500">
        <span className="mr-3 inline-flex items-center gap-1">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-indigo-400" /> scored in your
          analysis
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-slate-300" /> reference only
        </span>
      </p>
    </div>
  );
}
