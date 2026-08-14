import { apiAssetBaseUrl } from "../../api/client";

interface SagittalCrossfadeProps {
  /** Filename of the target sound's real sagittal diagram (e.g. "v.svg"). */
  targetImage: string;
  ipa: string;
  /** True while audio is actively sounding — crossfades from the shared
   * rest-pose diagram to the target pose, and back when playback stops. */
  isPlaying: boolean;
}

/**
 * Crossfades between the shared rest-pose sagittal diagram (`neutral.svg`)
 * and a sound's target-pose diagram while audio plays, using only genuine
 * source images (Wright & McCloy, UW Linguistics, CC0) — no synthesized
 * in-between frames. Two stacked, absolutely-positioned images with an
 * opacity transition is enough for a real (if simple) sense of movement,
 * since there are only two real poses available per sound, not a full
 * motion sequence.
 */
export function SagittalCrossfade({ targetImage, ipa, isPlaying }: SagittalCrossfadeProps) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-2">
      <div className="relative mx-auto h-48 w-auto">
        <img
          src={`${apiAssetBaseUrl}/sagittal/neutral.svg`}
          alt="Rest position"
          className={`absolute inset-0 mx-auto h-48 w-auto transition-opacity duration-300 ${
            isPlaying ? "opacity-0" : "opacity-100"
          }`}
        />
        <img
          src={`${apiAssetBaseUrl}/sagittal/${targetImage}`}
          alt={`Vocal-tract cross-section for /${ipa}/`}
          className={`absolute inset-0 mx-auto h-48 w-auto transition-opacity duration-300 ${
            isPlaying ? "opacity-100" : "opacity-0"
          }`}
        />
      </div>
      <p className="mt-1 text-center text-[10px] text-slate-400">
        Wright &amp; McCloy, UW Linguistics (CC0) — click Listen to see the target position
      </p>
    </div>
  );
}
