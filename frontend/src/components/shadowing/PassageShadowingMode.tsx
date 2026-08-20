import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { RecordButton } from "../recording/RecordButton";
import { LiveReferenceGraph } from "./LiveReferenceGraph";
import { StressedPassage } from "./StressedPassage";
import { ShadowingResults } from "./ShadowingResults";
import { useMediaRecorder } from "../../hooks/useMediaRecorder";
import { useShadowingPolling } from "../../hooks/useShadowingPolling";
import { fetchReferenceAudio, getReferenceData, uploadShadowingAttempt } from "../../api/shadowing";
import { randomPromptSentence } from "../../lib/promptSentences";
import { formatElapsed } from "../../lib/format";
import { acousticStressPositions } from "../../lib/stress";
import type { ReferenceData } from "../../api/types";

/**
 * The "Role-Play" method: three passes over the same passage, each building
 * toward real-time shadowing rather than jumping straight to it.
 *   1. Active Listen - just watch/listen, tap or nod along by ear.
 *   2. Under-Talk - play it again, but hum the pitch contour instead of the
 *      words ("Mmm-MM-mmm-mmm-MM-mmm") - decouples hearing the melody of
 *      the sentence from the distraction of spelling/word content.
 *   3. Duet - the real thing: jump in on top of the reference and try to
 *      finish exactly when it does. Finishing late almost always means the
 *      small function words were said too fully instead of shrunk down.
 * Passes 1-2 are listen-only (no recording); pass 3 records and compares
 * against Piper's own reading of this exact passage.
 */
const PASSES = [
  {
    key: 1,
    label: "1. Active Listen",
    instructions:
      "Watch/listen without speaking. Tap your finger or nod along to whatever feels stressed, by ear - the real pitch chart appears below once you've heard it, so you can check yourself against it afterward.",
  },
  {
    key: 2,
    label: "2. Under-Talk",
    instructions:
      'Play it again, but hum the pitch instead of saying the words ("Mmm-MM-mmm-mmm-MM-mmm"). This forces your brain to hear the musical up-and-down of the sentence, separate from the words themselves.',
  },
  {
    key: 3,
    label: "3. Duet (record)",
    instructions:
      "Now the real thing — jump in on top of the reference and try to finish your sentence at the exact moment it does. Finishing late almost always means the small unstressed words were said too fully instead of shrunk down.",
  },
] as const;

export function PassageShadowingMode() {
  const [passage, setPassage] = useState(() => randomPromptSentence());
  const [referenceData, setReferenceData] = useState<ReferenceData | null>(null);
  const [isLoadingReference, setIsLoadingReference] = useState(false);
  const [activeAttemptId, setActiveAttemptId] = useState<number | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [pass, setPass] = useState<1 | 2 | 3>(1);

  const [refIsPlaying, setRefIsPlaying] = useState(false);
  const [refIsLoading, setRefIsLoading] = useState(false);
  const [refCurrentTime, setRefCurrentTime] = useState(0);
  const [hasPlayedOnce, setHasPlayedOnce] = useState(false);
  const refAudioRef = useRef<HTMLAudioElement | null>(null);

  const queryClient = useQueryClient();
  const {
    isRecording,
    startRecording,
    stopRecording,
    audioBlob: attemptBlob,
    elapsedSeconds,
    error: recordError,
    reset: resetRecorder,
  } = useMediaRecorder({ video: true });

  const wasPlayingRef = useRef(false);

  const attempt = useShadowingPolling(activeAttemptId ?? undefined);
  const attemptDone = attempt.data?.status === "completed" || attempt.data?.status === "failed";

  useEffect(() => {
    return () => {
      refAudioRef.current?.pause();
    };
  }, []);

  // Auto-stop the recording once the reference finishes playing - you're
  // shadowing *along with* it, so there's nothing left to shadow once it ends.
  useEffect(() => {
    if (refIsPlaying) wasPlayingRef.current = true;
    if (!refIsPlaying && wasPlayingRef.current && isRecording) {
      wasPlayingRef.current = false;
      stopRecording();
    }
  }, [refIsPlaying, isRecording, stopRecording]);

  /** Plays the reference audio locally, tracking playback position so
   * StressedPassage can live-highlight the current word - separate from
   * useSpeak, since shadowing needs the audio and the profile/word timing
   * (both fetched with the same slower, natural-pace length_scale - see
   * backend/app/services/shadowing.py's REFERENCE_LENGTH_SCALE) to be the
   * exact same synthesis, not whatever useSpeak's generic default plays. */
  async function playReference(text: string) {
    setRefIsLoading(true);
    try {
      const blob = await fetchReferenceAudio(text);
      const url = URL.createObjectURL(blob);
      refAudioRef.current?.pause();
      const audio = new Audio(url);
      refAudioRef.current = audio;

      const onStopped = () => {
        if (refAudioRef.current !== audio) return;
        setRefIsPlaying(false);
        setHasPlayedOnce(true);
      };
      // Rounding to the nearest 50ms and skipping no-op updates keeps this
      // from re-rendering on every raw timeupdate tick - LiveReferenceGraph
      // re-draws a full recharts line on every currentTime change, and
      // doing that at full tick rate was heavy enough to visibly lag the
      // word highlight too.
      let lastReported = -1;
      audio.addEventListener("timeupdate", () => {
        if (refAudioRef.current !== audio) return;
        const rounded = Math.round(audio.currentTime * 20) / 20;
        if (rounded === lastReported) return;
        lastReported = rounded;
        setRefCurrentTime(rounded);
      });
      audio.addEventListener("ended", onStopped);
      audio.addEventListener("pause", onStopped);

      setRefCurrentTime(0);
      setRefIsPlaying(true);
      await audio.play();
    } finally {
      setRefIsLoading(false);
    }
  }

  async function loadReference(text: string) {
    setIsLoadingReference(true);
    setReferenceData(null);
    try {
      const data = await getReferenceData(text);
      setReferenceData(data);
    } finally {
      setIsLoadingReference(false);
    }
  }

  useEffect(() => {
    loadReference(passage);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function newPassage() {
    const next = randomPromptSentence();
    setPassage(next);
    loadReference(next);
    resetRecorder();
    setActiveAttemptId(null);
    setHasPlayedOnce(false);
  }

  async function startShadowing() {
    resetRecorder();
    setActiveAttemptId(null);
    setUploadError(null);
    wasPlayingRef.current = false;
    await startRecording();
    playReference(passage);
  }

  useEffect(() => {
    if (attemptBlob && !isRecording && activeAttemptId === null) {
      setUploadError(null);
      uploadShadowingAttempt(attemptBlob, passage, "shadowing.webm")
        .then((res) => setActiveAttemptId(res.id))
        .catch(() => setUploadError("Upload failed - check the backend is running and try again."));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attemptBlob, isRecording]);

  useEffect(() => {
    if (attemptDone) {
      queryClient.invalidateQueries({ queryKey: ["shadowing-attempt", activeAttemptId] });
    }
  }, [attemptDone, activeAttemptId, queryClient]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {PASSES.map((p) => (
          <button
            key={p.key}
            type="button"
            onClick={() => setPass(p.key)}
            disabled={isRecording}
            className={`rounded-full px-3 py-1.5 text-sm font-medium transition-colors disabled:opacity-50 ${
              pass === p.key
                ? "bg-indigo-600 text-white"
                : "border border-slate-300 text-slate-600 hover:bg-slate-100"
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>
      <p className="-mt-4 text-sm text-slate-500">{PASSES[pass - 1].instructions}</p>

      <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Passage — <span className="font-bold text-slate-700">bold</span> words have a real
            pitch peak, <span className="text-slate-400">small</span> ones don't
          </p>
          <button
            type="button"
            onClick={newPassage}
            disabled={isRecording}
            className="shrink-0 text-xs font-medium text-indigo-600 hover:underline disabled:opacity-50"
          >
            New passage
          </button>
        </div>
        <div className="mt-2">
          <StressedPassage
            text={passage}
            referenceWords={referenceData?.words}
            stressedPositions={acousticStressPositions(
              referenceData?.words,
              referenceData?.profile.pitch_contour,
              referenceData?.profile.duration
            )}
            currentTime={refCurrentTime}
            isLive={refIsPlaying || hasPlayedOnce}
          />
        </div>
      </div>

      {referenceData && hasPlayedOnce && (
        <div>
          <p className="mb-1 text-xs font-medium uppercase tracking-wide text-slate-500">
            Real pitch — the actual acoustic stress from what you just heard
          </p>
          <LiveReferenceGraph
            profile={referenceData.profile}
            words={referenceData.words}
            currentTime={refCurrentTime}
            isPlaying={refIsPlaying}
          />
        </div>
      )}
      {referenceData && !hasPlayedOnce && (
        <p className="text-center text-sm text-slate-400">
          Listen once first — the real pitch chart appears here afterward.
        </p>
      )}

      <div className="flex flex-col items-center gap-4 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        {pass < 3 ? (
          <>
            <button
              type="button"
              onClick={() => playReference(passage)}
              disabled={isLoadingReference || !referenceData || refIsPlaying || refIsLoading}
              className="flex h-32 w-32 items-center justify-center rounded-full bg-indigo-600 text-base font-semibold text-white shadow-lg transition-transform hover:bg-indigo-700 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isLoadingReference ? "Loading…" : refIsPlaying || refIsLoading ? "Playing…" : "▶ Play"}
            </button>
            <p className="text-sm text-slate-500">
              {isLoadingReference
                ? "Preparing the passage — the button enables in a moment."
                : pass === 1
                  ? "Listen and tap/nod along — no recording on this pass."
                  : "Hum the pitch along with it — no recording on this pass."}
            </p>
          </>
        ) : (
          <>
            <RecordButton
              isRecording={isRecording}
              onStart={startShadowing}
              onStop={stopRecording}
              disabled={isLoadingReference || !referenceData}
            />
            <p className="font-mono text-lg text-slate-700">{formatElapsed(elapsedSeconds)}</p>
            {isRecording && (refIsPlaying || refIsLoading) && (
              <p className="text-sm text-indigo-600">🔊 Reference playing — shadow it now</p>
            )}
            {isRecording && !refIsPlaying && !refIsLoading && (
              <p className="text-sm text-slate-500">Recording — stops automatically when the reference ends</p>
            )}
            <p className="text-xs text-slate-400">
              No headphones? That's fine — the recorder enables echo cancellation, so your mic
              shouldn't pick up much of what's playing from your speakers.
            </p>
          </>
        )}
        {isLoadingReference && <p className="text-sm text-slate-500">Loading reference…</p>}

        {(recordError || uploadError) && (
          <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{recordError || uploadError}</p>
        )}
      </div>

      {activeAttemptId && (
        <ShadowingResults attemptId={activeAttemptId} attempt={attempt.data} isDone={attemptDone} />
      )}
    </div>
  );
}
