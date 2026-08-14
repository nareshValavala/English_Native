import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { WeeklyProgressPoint } from "../../api/types";

interface WeeklyScoreChartProps {
  points: WeeklyProgressPoint[];
}

/** Weekly pronunciation-score trend line. */
export function WeeklyScoreChart({ points }: WeeklyScoreChartProps) {
  if (points.length === 0) {
    return (
      <p className="rounded-lg border border-slate-200 bg-white p-6 text-center text-slate-500">
        Not enough data yet — complete a few recordings to see your trend.
      </p>
    );
  }

  return (
    <div className="h-72 w-full rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={points} margin={{ top: 8, right: 16, left: -16, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
          <XAxis dataKey="week_label" tick={{ fontSize: 12 }} stroke="#64748b" />
          <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} stroke="#64748b" />
          <Tooltip
            formatter={(value) => [Math.round(Number(value)), "Avg score"]}
          />
          <Line
            type="monotone"
            dataKey="avg_score"
            stroke="#4f46e5"
            strokeWidth={2}
            dot={{ r: 4 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
