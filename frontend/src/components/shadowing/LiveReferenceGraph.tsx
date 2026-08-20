import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { wordAtTime } from "../../lib/stress";
import type { ProsodyProfile, ReferenceWordTiming } from "../../api/types";

interface LiveReferenceGraphProps {
  profile: ProsodyProfile;
  words: ReferenceWordTiming[];
  currentTime: number;
  isPlaying: boolean;
}

function HoverTooltip({
  active,
  label,
  words,
  duration,
}: {
  active?: boolean;
  label?: number;
  words: ReferenceWordTiming[];
  duration: number;
}) {
  if (!active || label === undefined) return null;
  const word = wordAtTime(words, label * duration);
  if (!word) return null;
  return (
    <div className="rounded-md border border-slate-200 bg-white px-2 py-1 text-sm font-semibold text-indigo-600 shadow-sm">
      {word.word}
    </div>
  );
}

/**
 * The reference's real pitch contour - not a guess at stress, the actual
 * acoustic pitch/loudness peaks Piper produced. The faint full line shows
 * what's coming (or, once playback ends, the whole thing); the bold indigo
 * portion is what's already played. Two ways to tie a point on the curve
 * back to a word: live, the current word labels the moving playhead as it
 * plays; any time (playing or not, including well after playback ends, for
 * actually studying the shape), hover anywhere on the line to see which
 * word that point belongs to.
 */
export function LiveReferenceGraph({ profile, words, currentTime, isPlaying }: LiveReferenceGraphProps) {
  const progress = profile.duration > 0 ? currentTime / profile.duration : 0;
  const played = profile.pitch_contour.filter((p) => p.t <= progress);
  const currentWord = isPlaying ? wordAtTime(words, currentTime)?.word : undefined;

  return (
    <div className="w-full rounded-lg border border-slate-200 bg-white p-3 shadow-sm">
      {currentWord && <p className="mb-1 text-center text-sm font-semibold text-indigo-600">{currentWord}</p>}
      {!isPlaying && (
        <p className="mb-1 text-center text-xs text-slate-400">Hover the line below to see each word</p>
      )}
      <div className="h-36 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={profile.pitch_contour} margin={{ top: 16, right: 8, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis dataKey="t" type="number" domain={[0, 1]} hide />
            <YAxis dataKey="hz" tick={{ fontSize: 10 }} stroke="#94a3b8" width={32} />
            <Tooltip
              content={<HoverTooltip words={words} duration={profile.duration} />}
              cursor={{ stroke: "#c7d2fe", strokeWidth: 1 }}
            />
            <Line
              data={profile.pitch_contour}
              dataKey="hz"
              type="monotone"
              dot={false}
              stroke="#e2e8f0"
              strokeWidth={2}
              isAnimationActive={false}
            />
            <Line
              data={played}
              dataKey="hz"
              type="monotone"
              dot={false}
              stroke="#4f46e5"
              strokeWidth={2.5}
              isAnimationActive={false}
            />
            {isPlaying && (
              <ReferenceLine
                x={progress}
                stroke="#4f46e5"
                strokeDasharray="3 3"
                label={
                  currentWord
                    ? { value: currentWord, position: "insideTopLeft", fill: "#4f46e5", fontSize: 12, fontWeight: 600 }
                    : undefined
                }
              />
            )}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
