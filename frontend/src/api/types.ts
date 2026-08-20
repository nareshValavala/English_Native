/**
 * TypeScript mirrors of the backend Pydantic schemas.
 *
 * Kept field-for-field identical to:
 *   backend/app/schemas/recording.py
 *   backend/app/schemas/analysis.py
 *   backend/app/schemas/practice.py
 *   backend/app/schemas/progress.py
 *
 * Do not rename/reshape fields here without checking those files first.
 */

/** Recording.status state machine (see app/services/analysis_pipeline.py). */
export type RecordingStatus =
  | "pending"
  | "transcribing"
  | "analyzing"
  | "completed"
  | "failed";

/** Response from POST /api/recordings (202 Accepted). */
export interface RecordingCreateResponse {
  id: number;
  status: string;
}

/** One row from GET /api/recordings. */
export interface RecordingListItem {
  id: number;
  created_at: string;
  prompt_text: string | null;
  overall_score: number | null;
  status: string;
}

/** One pronunciation issue attached to a recording. */
export interface IssueRead {
  id: number;
  recording_id: number;
  word: string | null;
  category: string;
  problem: string;
  severity_score: number;
  american_version: string | null;
  practice_words: string[];
  practice_sentence: string | null;
  recommendation: string | null;
  word_start: number | null;
  word_end: number | null;
}

/** Response from GET /api/recordings/{id}. */
export interface RecordingDetail {
  id: number;
  created_at: string;
  prompt_text: string | null;
  audio_path: string;
  duration_seconds: number | null;
  transcript: string | null;
  overall_score: number | null;
  status: string;
  error_message: string | null;
  issues: IssueRead[];
}

/** Response from GET /api/practice/today. */
export interface TodaysPracticePlan {
  focus_categories: string[];
  warmup_words: string[];
  practice_sentence: string;
  based_on_recordings: number;
}

/** Request body for POST /api/practice/history. */
export interface PracticeHistoryCreate {
  category?: string | null;
  exercise: string;
  score_before?: number | null;
  score_after?: number | null;
  recording_id?: number | null;
}

/** Response row from GET/POST /api/practice/history. */
export interface PracticeHistoryRead {
  id: number;
  date: string;
  category: string | null;
  exercise: string;
  score_before: number | null;
  score_after: number | null;
  recording_id: number | null;
}

/** One point in GET /api/progress/weekly. */
export interface WeeklyProgressPoint {
  week_label: string;
  avg_score: number;
  recording_count: number;
}

/** Shape of ProgressSummary.most_improved (a plain dict on the backend; this
 * mirrors what app/services/progress_service.py actually populates it with). */
export interface MostImprovedEntry {
  category: string;
  display_name: string;
  delta: number;
}

/** Shape of ProgressSummary.needs_work (a plain dict on the backend; this
 * mirrors what app/services/progress_service.py actually populates it with). */
export interface NeedsWorkEntry {
  category: string;
  display_name: string;
  avg_score: number;
}

/** Response from GET /api/progress/summary. */
export interface ProgressSummary {
  most_improved: MostImprovedEntry | null;
  needs_work: NeedsWorkEntry | null;
}

/** Response from GET /api/profile/accent-profile. */
export interface LessonProgressEntry {
  category: string;
  display_name: string;
  attempts_count: number;
  consecutive_pass_count: number;
  mastered: boolean;
  mastered_at: string | null;
  last_attempt_score: number | null;
}

export interface PracticeWordEntry {
  word: string;
  category: string;
  category_display_name: string;
  times_flagged: number;
  avg_severity_score: number;
}

export interface AccentProfile {
  available: boolean;
  recordings_count: number;
  needed: number;
  strengths: string[];
  weaknesses: string[];
  practice_words: PracticeWordEntry[];
}

/** Mirrors backend/app/services/prosody.py's extract_profile() output. */
export interface ProsodyProfile {
  duration: number;
  pitch_contour: { t: number; hz: number }[];
  syllable_times: number[];
  npvi: number | null;
  syllable_rate: number;
}

export interface ReferenceWordTiming {
  word: string;
  start: number;
  end: number;
}

export interface ReferenceData {
  profile: ProsodyProfile;
  words: ReferenceWordTiming[];
}

export interface ShadowingAttemptCreateResponse {
  id: number;
  status: string;
}

export interface ShadowingAttemptDetail {
  id: number;
  created_at: string;
  passage_text: string;
  status: string;
  error_message: string | null;
  reference_profile: ProsodyProfile;
  user_profile: ProsodyProfile | null;
}
