import { useQuery } from "@tanstack/react-query";
import { getRecording } from "../api/recordings";
import type { RecordingDetail } from "../api/types";

const TERMINAL_STATUSES = new Set(["completed", "failed"]);
const POLL_INTERVAL_MS = 2000;

/**
 * Polls GET /api/recordings/{id} every ~2s while the recording is still
 * being processed (status "pending" | "transcribing" | "analyzing"), and
 * stops once status is "completed" or "failed".
 */
export function useRecordingPolling(id: number | string | undefined) {
  return useQuery<RecordingDetail>({
    queryKey: ["recording", id],
    queryFn: () => getRecording(id as number | string),
    enabled: id !== undefined,
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      if (status && TERMINAL_STATUSES.has(status)) {
        return false;
      }
      return POLL_INTERVAL_MS;
    },
  });
}
