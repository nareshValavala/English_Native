import { type ReactNode, useEffect, useRef } from "react";
import { useMediaRecorder } from "../../hooks/useMediaRecorder";
import { formatElapsed } from "../../lib/format";
import { AudioPlayer } from "./AudioPlayer";
import { RecordButton } from "./RecordButton";

interface AudioRecorderProps {
  /** Render extra actions (e.g. "Log session") once a take exists. */
  children?: (args: { blob: Blob; reset: () => void }) => ReactNode;
  /** Fires once, automatically, right after a recording stops and its blob
   * is ready — lets a caller (e.g. RecordPage) skip a manual "Analyze"
   * click. Does not replace `children`, which still renders alongside it. */
  onRecordingComplete?: (blob: Blob) => void;
}

/**
 * Composes useMediaRecorder + RecordButton + AudioPlayer into one reusable
 * record/playback block, shared by RecordPage and PracticePage.
 */
export function AudioRecorder({ children, onRecordingComplete }: AudioRecorderProps) {
  const {
    isRecording,
    startRecording,
    stopRecording,
    audioBlob,
    elapsedSeconds,
    error,
    reset,
  } = useMediaRecorder();

  const firedForBlob = useRef<Blob | null>(null);
  useEffect(() => {
    if (audioBlob && !isRecording && firedForBlob.current !== audioBlob) {
      firedForBlob.current = audioBlob;
      onRecordingComplete?.(audioBlob);
    }
    if (!audioBlob) {
      firedForBlob.current = null;
    }
  }, [audioBlob, isRecording, onRecordingComplete]);

  return (
    <div className="flex flex-col items-center gap-4">
      <RecordButton
        isRecording={isRecording}
        onStart={startRecording}
        onStop={stopRecording}
      />
      <p className="font-mono text-lg text-slate-700">
        {formatElapsed(elapsedSeconds)}
      </p>

      {error && (
        <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}

      {audioBlob && !isRecording && (
        <div className="w-full max-w-sm space-y-3">
          <AudioPlayer blob={audioBlob} />
          <div className="flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={reset}
              className="rounded-md border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-100"
            >
              Record again
            </button>
            {children?.({ blob: audioBlob, reset })}
          </div>
        </div>
      )}
    </div>
  );
}
