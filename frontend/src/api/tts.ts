import { apiClient } from "./client";

/**
 * GET /api/tts — synthesizes `text` via the local VibeVoice server if it's
 * running (see backend/app/services/tts.py), returning WAV audio bytes.
 * Fails fast (fast 503 or a quick network error) if that server isn't
 * reachable — callers should catch and fall back to browser TTS, which is
 * exactly what `useSpeak` does.
 */
export async function fetchSpokenAudio(text: string, voice = "echo"): Promise<Blob> {
  const response = await apiClient.get<Blob>("/tts", {
    params: { text, voice },
    responseType: "blob",
    timeout: 30000,
  });
  return response.data;
}

/**
 * GET /api/tts/isolated — a short clip of just one phoneme's sound, clipped
 * out of a correctly-pronounced real word server-side (see
 * backend/app/services/phoneme_isolation.py). `words` should be the sound's
 * primary example word first, then its other example words as fallbacks —
 * some sounds (e.g. /h/) are too acoustically weak to detect in one word
 * but easy to find in another, so the backend tries each in turn.
 */
export async function fetchIsolatedSound(words: string[], ipa: string): Promise<Blob> {
  const response = await apiClient.get<Blob>("/tts/isolated", {
    params: { words, ipa },
    paramsSerializer: { indexes: null },
    responseType: "blob",
    timeout: 30000,
  });
  return response.data;
}

export interface VisemeCue {
  start: number;
  end: number;
  value: string;
}

/**
 * GET /api/tts/visemes — timestamped mouth-shape timeline for `text`,
 * lining up with the audio `fetchSpokenAudio` returns for the same
 * (text, voice) pair (both resolve to the same cached WAV server-side).
 * Requires both the VibeVoice server and the local Rhubarb Lip Sync binary;
 * throws on failure — callers should treat this as optional and just skip
 * animation rather than block playback.
 */
export async function fetchVisemes(text: string, voice = "echo"): Promise<VisemeCue[]> {
  const response = await apiClient.get<{ cues: VisemeCue[] }>("/tts/visemes", {
    params: { text, voice },
    timeout: 30000,
  });
  return response.data.cues;
}
