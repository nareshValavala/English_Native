import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { RecordButton } from "../recording/RecordButton";
import { ShadowingResults } from "./ShadowingResults";
import { useMediaRecorder } from "../../hooks/useMediaRecorder";
import { useShadowingPolling } from "../../hooks/useShadowingPolling";
import { uploadShadowingAttempt } from "../../api/shadowing";
import { formatElapsed } from "../../lib/format";
import { parseYouTubeId, youtubeEmbedUrl } from "../../lib/youtube";

// Each of these was individually verified to exist via YouTube's oEmbed API
// before being listed here (title/channel below are what oEmbed returned,
// not guessed) - clicking one loads it directly in the iframe, no new tab.
const VIDEO_SUGGESTIONS = [
  { id: "sW8HIAWrd0E", title: "Introduction to VOA Learning English", channel: "VOA Learning English" },
  { id: "WR9_nsLyaEY", title: "Let's Learn English Lesson 1 - Welcome!", channel: "VOA Learning English" },
  { id: "DWHIH81ySaE", title: "VOA Learning English - Education Report #393", channel: "VOA Learning English" },
  { id: "yVPYHNslNyc", title: "English SHADOWING Practice", channel: "English Coach Chad" },
  { id: "h_LnkkgT4hc", title: "High-Level Shadowing Practice Speaking English", channel: "English Coach Chad" },
  { id: "CLWKDzj-wQU", title: "SHADOWING Pronunciation & Repeat-After-Me", channel: "English Coach Chad" },
  { id: "Bz8IEZVHiOw", title: "REAL American English Shadowing | Repeat After ME", channel: "Fluent American" },
  { id: "9bWQF05dZVI", title: "American Accent English Speaking Practice", channel: "English Easy Practice" },
  { id: "1MbsafElUL4", title: "Shadowing English with TED Talk", channel: "Blush & Learn" },
  { id: "qRHauytKDb4", title: "How to do the shadowing practice technique", channel: "Accent's Way English with Hadar" },
];

/**
 * Shadow a real video, at your own pace: play it yourself in the embed
 * (this app doesn't control YouTube's playback), hit Record when you're
 * ready, and speak along. Unlike Passage mode, there's no known text to
 * compare against upfront - the backend transcribes what you actually said
 * after upload and builds a matched Piper reference from that, so you still
 * get a real comparison (see ShadowingResults + backend run_analysis) even
 * though this app never touches the video's own audio.
 */
export function VideoShadowingMode() {
  const [videoUrlInput, setVideoUrlInput] = useState("");
  const [youtubeId, setYoutubeId] = useState<string | null>(null);
  const [activeAttemptId, setActiveAttemptId] = useState<number | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const queryClient = useQueryClient();
  const {
    isRecording,
    startRecording,
    stopRecording,
    audioBlob: attemptBlob,
    elapsedSeconds,
    error: recordError,
    reset: resetRecorder,
    videoStream,
  } = useMediaRecorder({ video: true });

  const videoPreviewRef = useRef<HTMLVideoElement | null>(null);
  const attempt = useShadowingPolling(activeAttemptId ?? undefined);
  const attemptDone = attempt.data?.status === "completed" || attempt.data?.status === "failed";

  useEffect(() => {
    if (videoPreviewRef.current) {
      videoPreviewRef.current.srcObject = videoStream;
    }
  }, [videoStream]);

  function loadVideo() {
    setYoutubeId(parseYouTubeId(videoUrlInput));
  }

  function startShadowing() {
    resetRecorder();
    setActiveAttemptId(null);
    setUploadError(null);
    startRecording();
  }

  useEffect(() => {
    if (attemptBlob && !isRecording && activeAttemptId === null) {
      setUploadError(null);
      uploadShadowingAttempt(attemptBlob, undefined, "video-shadow.webm")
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
      <p className="text-sm text-slate-500">
        Play the video yourself, then hit Record and shadow it — you control both, they aren't
        synced. When you upload, this app transcribes what you actually said and builds a
        matching Piper reference from it, so you still get a real comparison afterward.
      </p>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
          {youtubeId ? (
            <div className="aspect-video w-full">
              <iframe
                src={youtubeEmbedUrl(youtubeId)}
                title="Video to shadow"
                className="h-full w-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          ) : (
            <div className="max-h-72 overflow-y-auto p-4">
              <p className="mb-2 text-xs font-medium uppercase tracking-wide text-slate-500">
                Pick a speaker to shadow
              </p>
              <ul className="space-y-1">
                {VIDEO_SUGGESTIONS.map((s) => (
                  <li key={s.id}>
                    <button
                      type="button"
                      onClick={() => setYoutubeId(s.id)}
                      className="w-full rounded-md px-2 py-1.5 text-left hover:bg-slate-50"
                    >
                      <span className="block text-sm font-medium text-slate-800">{s.title}</span>
                      <span className="block text-xs text-slate-400">{s.channel}</span>
                    </button>
                  </li>
                ))}
              </ul>
              <p className="mt-2 px-2 text-xs text-slate-400">Or paste any other YouTube link below.</p>
            </div>
          )}
          <div className="flex gap-2 border-t border-slate-100 p-2">
            <input
              type="text"
              value={videoUrlInput}
              onChange={(e) => setVideoUrlInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && loadVideo()}
              placeholder="Paste a YouTube link…"
              className="min-w-0 flex-1 rounded-md border border-slate-300 px-2 py-1 text-sm"
            />
            <button
              type="button"
              onClick={loadVideo}
              className="shrink-0 rounded-md border border-slate-300 px-2 py-1 text-sm font-medium text-slate-600 hover:bg-slate-100"
            >
              Load
            </button>
          </div>
        </div>

        <div className="flex items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-slate-900">
          {videoStream ? (
            <video ref={videoPreviewRef} autoPlay muted playsInline className="aspect-video w-full" />
          ) : (
            <p className="p-4 text-center text-sm text-slate-400">
              Your camera preview appears here once you hit Record
            </p>
          )}
        </div>
      </div>

      <div className="flex flex-col items-center gap-4 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <RecordButton isRecording={isRecording} onStart={startShadowing} onStop={stopRecording} />
        <p className="font-mono text-lg text-slate-700">{formatElapsed(elapsedSeconds)}</p>
        <p className="text-xs text-slate-400">
          No headphones? That's fine — the recorder enables echo cancellation, so your mic
          shouldn't pick up much of what's playing from your speakers.
        </p>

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
