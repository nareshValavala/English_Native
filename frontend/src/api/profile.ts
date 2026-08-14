import { apiClient } from "./client";
import type { AccentProfile } from "./types";

/** GET /api/profile/accent-profile — locked until 20 completed recordings. */
export async function getAccentProfile(): Promise<AccentProfile> {
  const response = await apiClient.get<AccentProfile>(
    "/profile/accent-profile"
  );
  return response.data;
}
