import { apiClient } from "./client";

export interface SoundEntry {
  category: string;
  display_name: string;
  practice_words: string[];
  practice_sentence: string | null;
}

export interface SoundGroup {
  group: string;
  sounds: SoundEntry[];
}

/** GET /api/sounds — full reference listing of every tracked sound, grouped
 * like input.md's own Consonants/Vowels/Rhythm & Intonation breakdown. */
export async function getSounds(): Promise<SoundGroup[]> {
  const response = await apiClient.get<SoundGroup[]>("/sounds");
  return response.data;
}
