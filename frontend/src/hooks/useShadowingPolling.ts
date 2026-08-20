import { useQuery } from "@tanstack/react-query";
import { getShadowingAttempt } from "../api/shadowing";
import type { ShadowingAttemptDetail } from "../api/types";

const TERMINAL_STATUSES = new Set(["completed", "failed"]);
const POLL_INTERVAL_MS = 1500;

/** Same pattern as useRecordingPolling, for shadowing attempts. */
export function useShadowingPolling(id: number | string | undefined) {
  return useQuery<ShadowingAttemptDetail>({
    queryKey: ["shadowing-attempt", id],
    queryFn: () => getShadowingAttempt(id as number | string),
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
