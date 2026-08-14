import { apiClient } from "./client";
import type { ProgressSummary, WeeklyProgressPoint } from "./types";

/** GET /api/progress/weekly — one avg-score point per ISO week. */
export async function getWeeklyProgress(): Promise<WeeklyProgressPoint[]> {
  const response = await apiClient.get<WeeklyProgressPoint[]>(
    "/progress/weekly"
  );
  return response.data;
}

/** GET /api/progress/summary — most-improved / needs-work, or nulls if
 * fewer than 2 distinct ISO weeks of completed recordings exist yet. */
export async function getProgressSummary(): Promise<ProgressSummary> {
  const response = await apiClient.get<ProgressSummary>("/progress/summary");
  return response.data;
}
