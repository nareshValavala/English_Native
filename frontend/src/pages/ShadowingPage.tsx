import { useState } from "react";
import { PageContainer } from "../components/layout/PageContainer";
import { PassageShadowingMode } from "../components/shadowing/PassageShadowingMode";
import { VideoShadowingMode } from "../components/shadowing/VideoShadowingMode";

const MODES = [
  {
    key: "passage",
    label: "Shadow a Passage",
    description:
      "The guided Role-Play method (Active Listen → Under-Talk → Duet) against a passage read by Piper.",
  },
  {
    key: "video",
    label: "Shadow a Video",
    description: "Pick a real speaker on YouTube (or your own camera take) and shadow it directly.",
  },
] as const;

/**
 * Two independent, mutually-exclusive ways to shadow - picking one hides
 * the other entirely rather than showing both at once, which is confusing
 * about what's actually being recorded/analyzed. Passage mode is the
 * structured 3-pass exercise against a known text; Video mode is shadowing
 * whatever real video you pick, analyzed against a reference built from
 * transcribing what you actually said (never the video's own audio - see
 * VideoShadowingMode's own doc comment for why).
 */
export function ShadowingPage() {
  const [mode, setMode] = useState<(typeof MODES)[number]["key"]>("passage");
  const active = MODES.find((m) => m.key === mode)!;

  return (
    <PageContainer>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Shadowing</h1>
          <p className="mt-1 text-slate-500">{active.description}</p>
        </div>

        <div className="flex flex-wrap gap-2">
          {MODES.map((m) => (
            <button
              key={m.key}
              type="button"
              onClick={() => setMode(m.key)}
              className={`rounded-full px-4 py-2 text-sm font-medium transition-colors ${
                mode === m.key
                  ? "bg-indigo-600 text-white"
                  : "border border-slate-300 text-slate-600 hover:bg-slate-100"
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        {mode === "passage" ? <PassageShadowingMode /> : <VideoShadowingMode />}
      </div>
    </PageContainer>
  );
}
