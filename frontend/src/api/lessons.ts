import { apiClient } from "./client";
import type { LessonProgressEntry } from "./types";

/** GET /api/lessons/progress — mastery state for all 17 tracked categories. */
export async function getLessonProgress(): Promise<LessonProgressEntry[]> {
  const response = await apiClient.get<LessonProgressEntry[]>("/lessons/progress");
  return response.data;
}

/** GET /api/lessons/personalized-order — all 17 category codes ranked
 * worst-to-best from your actual recording history (categories never
 * flagged fall back to the end, in fixed taxonomy order). */
export async function getPersonalizedOrder(): Promise<string[]> {
  const response = await apiClient.get<{ order: string[] }>("/lessons/personalized-order");
  return response.data.order;
}

/** GET /api/lessons/mastery-streak — how many consecutive clean attempts
 * are required to master a lesson (kept server-authoritative so the UI
 * never hardcodes a number that could drift from the actual gating logic). */
export async function getMasteryStreak(): Promise<number> {
  const response = await apiClient.get<{ streak_required: number }>("/lessons/mastery-streak");
  return response.data.streak_required;
}
