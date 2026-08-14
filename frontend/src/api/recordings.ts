import { apiClient } from "./client";
import type {
  RecordingCreateResponse,
  RecordingDetail,
  RecordingListItem,
} from "./types";

/**
 * Upload a just-recorded audio blob for analysis.
 *
 * Matches backend/app/routers/recordings.py `POST /recordings`, which
 * expects a multipart form with fields `file` (UploadFile) and optional
 * `prompt_text` (Form). Returns 202 with { id, status: "pending" } — the
 * caller should navigate to the feedback dashboard and poll from there.
 */
export async function uploadRecording(
  audioBlob: Blob,
  promptText: string,
  fileName = "recording.webm",
  lessonCategory?: string
): Promise<RecordingCreateResponse> {
  const formData = new FormData();
  formData.append("file", audioBlob, fileName);
  formData.append("prompt_text", promptText);
  if (lessonCategory) formData.append("lesson_category", lessonCategory);

  const response = await apiClient.post<RecordingCreateResponse>(
    "/recordings",
    formData,
    {
      headers: { "Content-Type": "multipart/form-data" },
    }
  );
  return response.data;
}

/** GET /api/recordings — paginated list, most recent first. */
export async function getRecordings(
  skip = 0,
  limit = 20
): Promise<RecordingListItem[]> {
  const response = await apiClient.get<RecordingListItem[]>("/recordings", {
    params: { skip, limit },
  });
  return response.data;
}

/** GET /api/recordings/{id} — full detail including scored issues. */
export async function getRecording(id: number | string): Promise<RecordingDetail> {
  const response = await apiClient.get<RecordingDetail>(`/recordings/${id}`);
  return response.data;
}

/** DELETE /api/recordings/{id}. */
export async function deleteRecording(id: number | string): Promise<void> {
  await apiClient.delete(`/recordings/${id}`);
}

/**
 * DELETE /api/recordings — the Profile page's "reset" action. Deletes every
 * recording and its audio file; irreversible. Returns how many were deleted.
 */
export async function deleteAllRecordings(): Promise<{ deleted: number }> {
  const response = await apiClient.delete<{ deleted: number }>("/recordings");
  return response.data;
}

/**
 * GET /api/recordings/{id}/audio — the user's own recorded audio, either the
 * full clip (omit start/end) or one word's span (from that word's
 * `IssueRead.word_start`/`word_end`). This is genuinely the user's own
 * voice, unlike `fetchSpokenAudio`/`fetchIsolatedSound` which are synthesized
 * — used for "hear mine" alongside "hear it correctly" on flagged words.
 */
export async function fetchRecordingAudio(
  id: number | string,
  start?: number,
  end?: number
): Promise<Blob> {
  const response = await apiClient.get<Blob>(`/recordings/${id}/audio`, {
    params: start !== undefined && end !== undefined ? { start, end } : undefined,
    responseType: "blob",
    timeout: 30000,
  });
  return response.data;
}
