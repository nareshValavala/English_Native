import { apiClient, apiAssetBaseUrl } from "./client";
import type {
  ReferenceData,
  ShadowingAttemptCreateResponse,
  ShadowingAttemptDetail,
} from "./types";

/** GET /api/shadowing/reference — Piper's prosody profile for `text` plus
 * word-level timestamps (for live-highlighting the current word). */
export async function getReferenceData(text: string): Promise<ReferenceData> {
  const response = await apiClient.get<ReferenceData>("/shadowing/reference", {
    params: { text },
  });
  return response.data;
}

/** GET /api/shadowing/reference/audio — the actual reference audio to play
 * while shadowing (same underlying synthesis as the profile/words from
 * getReferenceData, so playback and the live word-highlight timing match). */
export async function fetchReferenceAudio(text: string): Promise<Blob> {
  const response = await apiClient.get<Blob>("/shadowing/reference/audio", {
    params: { text },
    responseType: "blob",
    timeout: 30000,
  });
  return response.data;
}

/**
 * POST /api/shadowing — upload a shadow attempt (video+audio blob).
 * `passageText` given (Passage mode) - the reference is the known text.
 * Omitted (Video mode: shadowing a YouTube video or a free camera take) -
 * the backend transcribes what was actually said and builds the reference
 * from that instead, once analysis runs.
 */
export async function uploadShadowingAttempt(
  blob: Blob,
  passageText?: string,
  fileName = "shadowing.webm"
): Promise<ShadowingAttemptCreateResponse> {
  const formData = new FormData();
  formData.append("file", blob, fileName);
  if (passageText) formData.append("passage_text", passageText);

  const response = await apiClient.post<ShadowingAttemptCreateResponse>("/shadowing", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return response.data;
}

/** GET /api/shadowing/{id} — poll until status is completed/failed. */
export async function getShadowingAttempt(id: number | string): Promise<ShadowingAttemptDetail> {
  const response = await apiClient.get<ShadowingAttemptDetail>(`/shadowing/${id}`);
  return response.data;
}

/** URL for GET /api/shadowing/{id}/video — used directly as a <video> src. */
export function shadowingVideoUrl(id: number | string): string {
  return `${apiAssetBaseUrl}/shadowing/${id}/video`;
}
