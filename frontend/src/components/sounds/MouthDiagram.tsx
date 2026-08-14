interface MouthDiagramProps {
  /** 0 (front) to 1 (back) — same axis as the vowel chart's backness. */
  tongueFrontBack: number;
  /** 0 (close/high, near the roof) to 1 (open/low, near the floor). */
  tongueHeight: number;
  lipShape: "rounded" | "spread" | "neutral" | "closed";
  voiced: boolean;
  /** Briefly pulses the airflow/voicing animation — call this when speak() fires. */
  animating?: boolean;
}

// Vocal-tract cross-section outline (a "sagittal section" - the standard
// simplified phonetics diagram: lips → roof of mouth → pharynx wall → down
// to the larynx → floor back to the lips). Built entirely from straight
// line segments with explicit, verifiable coordinates - no hand-tuned
// bezier curves - so it renders exactly as plotted, same reliable approach
// as the vowel chart's trapezoid.
const OUTLINE = [
  [30, 88], // upper lip
  [55, 68], // alveolar ridge
  [100, 55], // hard palate
  [150, 53], // soft palate / velum
  [163, 100], // back pharynx wall (upper)
  [160, 155], // pharynx wall (lower, toward larynx)
  [148, 178], // larynx
  [108, 168], // pharynx floor forward
  [72, 145], // tongue root
  [48, 118], // tongue floor
  [30, 106], // lower lip
];

function roofY(frontBack: number): number {
  return 76 - frontBack * 20; // front (lips) ~76, back (velum) ~56
}
function floorY(frontBack: number): number {
  return 112 + frontBack * 45; // front ~112, back (pharynx) ~157
}

/**
 * A simplified, schematic vocal-tract cross-section — the standard way
 * phonetics references show articulation, not a medical illustration.
 * Tongue position is plotted from the same height/backness data driving the
 * vowel chart; lip shape and the voicing pulse at the larynx are driven by
 * the phoneme's real classification (rounded/voiced), so the information
 * shown is accurate even though the art style is deliberately minimal.
 */
export function MouthDiagram({
  tongueFrontBack,
  tongueHeight,
  lipShape,
  voiced,
  animating,
}: MouthDiagramProps) {
  const tongueX = 40 + tongueFrontBack * 110;
  const rY = roofY(tongueFrontBack);
  const fY = floorY(tongueFrontBack);
  const tongueY = rY + (fY - rY) * (0.3 + tongueHeight * 0.55);

  const lipRx = lipShape === "rounded" ? 6 : lipShape === "spread" ? 11 : lipShape === "closed" ? 8 : 8;
  const lipRy = lipShape === "rounded" ? 9 : lipShape === "spread" ? 5 : lipShape === "closed" ? 2 : 7;

  const points = OUTLINE.map(([x, y]) => `${x},${y}`).join(" ");

  return (
    <svg viewBox="0 0 200 210" className="mx-auto w-full max-w-[220px]">
      {/* Head silhouette (background context, deliberately just a simple
          ellipse - forgiving of imprecision, unlike a hand-tuned outline)
          plus small nose/chin bumps and a jawline so this reads as a face
          in profile, not just an abstract cavity shape. */}
      <ellipse cx="108" cy="112" rx="88" ry="82" className="fill-orange-50 stroke-orange-200" strokeWidth="1.5" />
      <polygon points="8,80 26,62 30,88" className="fill-orange-50 stroke-orange-200" strokeWidth="1.5" />
      <polygon points="8,118 26,138 30,106" className="fill-orange-50 stroke-orange-200" strokeWidth="1.5" />
      <path d="M 22,145 Q 45,175 90,182" fill="none" className="stroke-orange-200" strokeWidth="1.5" />
      <circle cx="60" cy="45" r="3" className="fill-orange-200" />
      {/* eye, just above/behind the nose - a small recognizable "this is a face" cue */}

      {/* Vocal tract cavity cutaway */}
      <polygon points={points} className="fill-white stroke-slate-300" strokeWidth="2" />

      {/* Teeth, just inside the mouth opening */}
      <rect x="33" y="90" width="9" height="4" className="fill-slate-100 stroke-slate-300" strokeWidth="0.5" />
      <rect x="33" y="102" width="9" height="4" className="fill-slate-100 stroke-slate-300" strokeWidth="0.5" />

      {/* Lips at the front opening */}
      <ellipse cx="26" cy="97" rx={lipRx} ry={lipRy} className="fill-rose-300 stroke-rose-500" strokeWidth="1.5" />

      {/* Tongue position marker */}
      <circle
        cx={tongueX}
        cy={tongueY}
        r="10"
        className={`fill-indigo-500 ${animating ? "animate-pulse" : ""}`}
        opacity="0.9"
      />

      {/* Larynx / voicing indicator */}
      <circle cx="148" cy="172" r="6" className={voiced ? "fill-amber-500" : "fill-slate-300"} />
      {voiced && animating && (
        <circle cx="148" cy="172" r="6" className="fill-amber-400 animate-ping" />
      )}

      <text x="100" y="196" textAnchor="middle" className="fill-slate-500 text-[9px]">
        {voiced ? "voiced (vocal cords vibrate)" : "voiceless (no vibration)"}
      </text>
    </svg>
  );
}
