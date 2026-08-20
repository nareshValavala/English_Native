import { useCallback, useEffect, useRef, useState } from "react";
import { fetchIsolatedSound, fetchSpokenAudio, fetchVisemes, type VisemeCue } from "../api/tts";
import { cueAt } from "../lib/visemes";

/**
 * Speaks text aloud for the "Listen" convenience feature (never used for
 * analysis — only ever sends prompt/practice text, never your recorded
 * voice). Tries the local VibeVoice server first (natural-sounding,
 * reference-voice-conditioned — see backend/app/services/tts.py) and falls
 * back to the browser's built-in speechSynthesis if that server isn't
 * running. VibeVoice takes ~1hr to cold-start so this app never starts it
 * itself; the fallback exists specifically so "Listen" still works fine
 * when it's not up.
 *
 * When VibeVoice/Piper audio plays, also fetches a Rhubarb Lip Sync viseme
 * timeline (backend/app/services/lipsync.py) for the same text and exposes
 * the currently-active mouth shape via `currentViseme` while playing, so a
 * MouthDiagram can animate in sync. This is best-effort: if Rhubarb isn't
 * available, or the browser-TTS fallback is used, `currentViseme` just
 * stays null and nothing animates — audio playback is never blocked on it.
 * `isPlaying` is a coarser "is audio actively sounding right now" flag
 * (true from `audio.play()` until 'ended'/'pause'), used e.g. to crossfade
 * between a rest-pose and target-pose reference image during playback.
 */
export function useSpeak() {
  const browserTtsSupported = typeof window !== "undefined" && "speechSynthesis" in window;
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [currentViseme, setCurrentViseme] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (!browserTtsSupported) return;
    const load = () => setVoices(window.speechSynthesis.getVoices());
    load();
    window.speechSynthesis.addEventListener("voiceschanged", load);
    return () => window.speechSynthesis.removeEventListener("voiceschanged", load);
  }, [browserTtsSupported]);

  const speakViaBrowser = useCallback(
    (text: string) => {
      setCurrentViseme(null);
      setIsPlaying(false);
      if (!browserTtsSupported || !text.trim()) return;
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = "en-US";
      utterance.rate = 0.95;

      const currentVoices = voices.length ? voices : window.speechSynthesis.getVoices();
      const isEnUS = (v: SpeechSynthesisVoice) => v.lang === "en-US" || v.lang.startsWith("en-US");
      const preferred =
        currentVoices.find((v) => isEnUS(v) && /natural|neural/i.test(v.name)) ??
        currentVoices.find((v) => isEnUS(v) && /online/i.test(v.name)) ??
        currentVoices.find((v) => isEnUS(v) && /zira/i.test(v.name)) ??
        currentVoices.find(isEnUS) ??
        currentVoices.find((v) => v.lang.startsWith("en"));
      if (preferred) utterance.voice = preferred;

      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(utterance);
    },
    [browserTtsSupported, voices]
  );

  const playBlob = useCallback(async (blob: Blob, cues: VisemeCue[]) => {
    const url = URL.createObjectURL(blob);
    // Pausing the outgoing audio element fires its own 'pause' event,
    // possibly asynchronously - without the `audioRef.current !== audio`
    // guards below, that stale event could fire after this new audio's
    // `setIsPlaying(true)` and incorrectly clobber it back to false.
    audioRef.current?.pause();
    const audio = new Audio(url);
    audioRef.current = audio;

    const onStopped = () => {
      if (audioRef.current !== audio) return; // stale listener from a replaced audio element
      setCurrentViseme(null);
      setIsPlaying(false);
    };
    setCurrentTime(0);
    const onTimeUpdate = () => {
      if (audioRef.current !== audio) return;
      setCurrentTime(audio.currentTime);
      if (cues.length) setCurrentViseme(cueAt(cues, audio.currentTime)?.value ?? "X");
    };
    audio.addEventListener("timeupdate", onTimeUpdate);
    if (!cues.length) setCurrentViseme(null);
    audio.addEventListener("ended", onStopped);
    audio.addEventListener("pause", onStopped);

    setIsPlaying(true);
    await audio.play();
  }, []);

  const speak = useCallback(
    async (text: string) => {
      if (!text.trim()) return;
      setIsLoading(true);
      try {
        const blob = await fetchSpokenAudio(text);

        let cues: VisemeCue[] = [];
        try {
          cues = await fetchVisemes(text);
        } catch {
          // Rhubarb unavailable or failed - audio still plays, just without animation.
        }

        await playBlob(blob, cues);
      } catch {
        // VibeVoice server not running/reachable, or playback failed for
        // some other reason — fall back to the browser voice rather than
        // leaving "Listen" silently broken.
        speakViaBrowser(text);
      } finally {
        setIsLoading(false);
      }
    },
    [speakViaBrowser, playBlob]
  );

  /**
   * Plays just one phoneme's sound, clipped server-side out of a real,
   * correctly-pronounced word (see backend/app/services/phoneme_isolation.py)
   * — used by the Sounds page instead of `speak()` for its "hear this sound"
   * playback, since no TTS engine can say a bare phoneme on its own; `speak()`
   * would only ever be able to play a whole carrier word. `words` should be
   * the sound's primary example word first, then other example words as
   * fallbacks the backend can try if the first doesn't work. No viseme
   * timeline is fetched — a fragment a few hundred milliseconds long isn't
   * long enough for mouth animation to add anything.
   */
  const speakIsolated = useCallback(
    async (words: string[], ipa: string) => {
      if (!words.length) return;
      setIsLoading(true);
      try {
        const blob = await fetchIsolatedSound(words, ipa);
        await playBlob(blob, []);
      } catch {
        speakViaBrowser(words[0]);
      } finally {
        setIsLoading(false);
      }
    },
    [speakViaBrowser, playBlob]
  );

  // HTML5 <audio> playback is essentially universal, so "Listen" always has
  // at least a shot at working (VibeVoice) even on browsers/environments
  // without speechSynthesis; only fully hide the button in the (very rare)
  // case neither path exists.
  const isSupported = true;

  return { speak, speakIsolated, isSupported, isLoading, currentViseme, isPlaying, currentTime };
}
