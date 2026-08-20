import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { ProsodyProfile } from "../../api/types";

interface ProsodyComparisonChartProps {
  reference: ProsodyProfile;
  attempt: ProsodyProfile;
}

/**
 * Overlays the reference (Piper) and your attempt's pitch contours on one
 * chart. Time is normalized to each clip's own [0, 1] duration (see
 * prosody.py's extract_profile) since the two recordings are essentially
 * never the same length - comparing by position-in-utterance is what makes
 * two differently-paced clips comparable at all.
 */
export function ProsodyComparisonChart({ reference, attempt }: ProsodyComparisonChartProps) {
  return (
    <div className="h-72 w-full rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart margin={{ top: 8, right: 16, left: -16, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
          <XAxis
            dataKey="t"
            type="number"
            domain={[0, 1]}
            tickFormatter={(v) => `${Math.round(v * 100)}%`}
            tick={{ fontSize: 12 }}
            stroke="#64748b"
            label={{ value: "Position in passage", position: "insideBottom", offset: -2, fontSize: 11 }}
          />
          <YAxis
            dataKey="hz"
            tick={{ fontSize: 12 }}
            stroke="#64748b"
            label={{ value: "Pitch (Hz)", angle: -90, position: "insideLeft", fontSize: 11 }}
          />
          <Tooltip
            formatter={(value) => [`${Math.round(Number(value))} Hz`, ""]}
            labelFormatter={(v) => `${Math.round(Number(v) * 100)}% through`}
          />
          <Legend />
          <Line
            name="Reference (Piper)"
            data={reference.pitch_contour}
            dataKey="hz"
            type="monotone"
            dot={false}
            stroke="#94a3b8"
            strokeWidth={2}
            isAnimationActive={false}
          />
          <Line
            name="Your attempt"
            data={attempt.pitch_contour}
            dataKey="hz"
            type="monotone"
            dot={false}
            stroke="#4f46e5"
            strokeWidth={2}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
