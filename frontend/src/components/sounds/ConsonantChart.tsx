import type { Consonant, Manner, Place } from "../../lib/phonemeReference";

const PLACES: Place[] = [
  "bilabial",
  "labiodental",
  "dental",
  "alveolar",
  "post-alveolar",
  "palatal",
  "velar",
  "glottal",
];

const MANNERS: Manner[] = ["stop", "nasal", "fricative", "affricate", "approximant", "lateral approximant"];

interface ConsonantChartProps {
  consonants: Consonant[];
  onSelect: (c: Consonant) => void;
  selected?: Consonant | null;
}

/** Standard IPA consonant table: place of articulation (columns) x manner of
 * articulation (rows), voiceless/voiced pairs grouped in each cell. */
export function ConsonantChart({ consonants, onSelect, selected }: ConsonantChartProps) {
  const byCell = new Map<string, Consonant[]>();
  for (const c of consonants) {
    const key = `${c.manner}|${c.place}`;
    const list = byCell.get(key) ?? [];
    list.push(c);
    byCell.set(key, list);
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
      <table className="w-full min-w-[640px] border-collapse text-center text-sm">
        <thead>
          <tr>
            <th className="p-1 text-left text-xs font-medium uppercase text-slate-400"> </th>
            {PLACES.map((p) => (
              <th key={p} className="p-1 text-xs font-medium capitalize text-slate-500">
                {p}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {MANNERS.map((manner) => (
            <tr key={manner} className="border-t border-slate-100">
              <th className="p-1 text-left text-xs font-medium capitalize text-slate-500">{manner}</th>
              {PLACES.map((place) => {
                const cell = byCell.get(`${manner}|${place}`) ?? [];
                return (
                  <td key={place} className="p-1">
                    {cell.length > 0 && (
                      <div className="flex items-center justify-center gap-1">
                        {cell.map((c) => {
                          const isSelected = selected?.ipa === c.ipa;
                          return (
                            <button
                              key={c.ipa}
                              type="button"
                              onClick={() => onSelect(c)}
                              className={`flex h-8 w-8 items-center justify-center rounded-md text-sm font-semibold text-white ${
                                c.trackedCategory
                                  ? isSelected
                                    ? "bg-indigo-600"
                                    : "bg-indigo-400 hover:bg-indigo-500"
                                  : isSelected
                                    ? "bg-slate-600"
                                    : "bg-slate-300 hover:bg-slate-400"
                              }`}
                            >
                              {c.ipa}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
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
