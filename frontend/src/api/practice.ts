import { apiClient } from "./client";
import type {
  PracticeHistoryCreate,
  PracticeHistoryRead,
  TodaysPracticePlan,
} from "./types";

/** GET /api/practice/today — today's generated 10-minute practice plan. */
export async function getTodayPractice(): Promise<TodaysPracticePlan> {
  const response = await apiClient.get<TodaysPracticePlan>("/practice/today");
  return response.data;
}

/** POST /api/practice/history — log a completed practice session. */
export async function createPracticeHistory(
  payload: PracticeHistoryCreate
): Promise<PracticeHistoryRead> {
  const response = await apiClient.post<PracticeHistoryRead>(
    "/practice/history",
    payload
  );
  return response.data;
}

/** GET /api/practice/history — paginated log of past practice sessions. */
export async function getPracticeHistory(
  skip = 0,
  limit = 20
): Promise<PracticeHistoryRead[]> {
  const response = await apiClient.get<PracticeHistoryRead[]>(
    "/practice/history",
    { params: { skip, limit } }
  );
  return response.data;
}
