import { useCallback, useEffect, useRef, useState } from "react";
import { pickSupportedMimeType, pickSupportedVideoMimeType } from "../lib/audioFormat";

export interface UseMediaRecorderOptions {
  /** Also capture the camera, not just the mic - used by shadowing, where
   * the video is kept for the user's own playback review (never analyzed;
   * see prosody.py, which only ever sees the extracted audio track). */
  video?: boolean;
}

export interface UseMediaRecorderResult {
  isRecording: boolean;
  startRecording: () => Promise<void>;
  stopRecording: () => void;
  audioBlob: Blob | null;
  elapsedSeconds: number;
  error: string | null;
  reset: () => void;
  /** Live camera stream while recording with `video: true` - bind to a
   * <video> element's srcObject for a live self-preview. Null otherwise. */
  videoStream: MediaStream | null;
}

/**
 * Wraps getUserMedia + MediaRecorder into a small, self-contained hook.
 *
 * Permission-denied / no-microphone / MediaRecorder-unsupported failures are
 * surfaced via `error` rather than thrown, so callers can render a friendly
 * message instead of crashing.
 */
export function useMediaRecorder(options: UseMediaRecorderOptions = {}): UseMediaRecorderResult {
  const { video = false } = options;
  const [isRecording, setIsRecording] = useState(false);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [videoStream, setVideoStream] = useState<MediaStream | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const mimeTypeRef = useRef<string>("");

  const clearTimer = useCallback(() => {
    if (intervalRef.current !== null) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  const stopTracks = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    setVideoStream(null);
  }, []);

  const startRecording = useCallback(async () => {
    setError(null);

    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setError(
        video
          ? "This browser does not support camera/microphone recording."
          : "This browser does not support microphone recording."
      );
      return;
    }
    if (typeof MediaRecorder === "undefined") {
      setError("This browser does not support MediaRecorder.");
      return;
    }

    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        // Explicit (not left to browser defaults) since shadowing plays a
        // reference through the speakers while the mic is live at the same
        // time - echoCancellation is exactly the "cancel out known audio
        // this same device is playing" feature, for anyone without
        // headphones. noiseSuppression/autoGainControl are just generally
        // useful for a speech-analysis recording either way.
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
        video,
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === "NotAllowedError") {
        setError(
          video
            ? "Camera/microphone access was denied. Please allow access and try again."
            : "Microphone access was denied. Please allow microphone access and try again."
        );
      } else if (err instanceof DOMException && err.name === "NotFoundError") {
        setError(video ? "No camera or microphone was found on this device." : "No microphone was found on this device.");
      } else {
        setError(video ? "Could not access the camera/microphone." : "Could not access the microphone.");
      }
      return;
    }

    streamRef.current = stream;
    chunksRef.current = [];
    setAudioBlob(null);
    setElapsedSeconds(0);
    setVideoStream(video ? stream : null);

    const mimeType = video ? pickSupportedVideoMimeType() : pickSupportedMimeType();
    mimeTypeRef.current = mimeType;

    let recorder: MediaRecorder;
    try {
      recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);
    } catch {
      setError("Failed to start recording with this browser's audio codecs.");
      stopTracks();
      return;
    }

    recorder.ondataavailable = (event: BlobEvent) => {
      if (event.data.size > 0) {
        chunksRef.current.push(event.data);
      }
    };

    recorder.onstop = () => {
      const blob = new Blob(chunksRef.current, {
        type: mimeTypeRef.current || (video ? "video/webm" : "audio/webm"),
      });
      setAudioBlob(blob);
      stopTracks();
      clearTimer();
    };

    recorder.onerror = () => {
      setError("Recording failed unexpectedly.");
      stopTracks();
      clearTimer();
      setIsRecording(false);
    };

    mediaRecorderRef.current = recorder;
    recorder.start();
    setIsRecording(true);

    intervalRef.current = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
  }, [clearTimer, stopTracks, video]);

  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
  }, []);

  const reset = useCallback(() => {
    setAudioBlob(null);
    setElapsedSeconds(0);
    setError(null);
    chunksRef.current = [];
  }, []);

  useEffect(() => {
    return () => {
      clearTimer();
      stopTracks();
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
        mediaRecorderRef.current.stop();
      }
    };
  }, [clearTimer, stopTracks]);

  return {
    isRecording,
    startRecording,
    stopRecording,
    audioBlob,
    elapsedSeconds,
    error,
    reset,
    videoStream,
  };
}
