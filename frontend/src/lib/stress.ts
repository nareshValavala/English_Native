/**
 * Word-level stress classification: content words (nouns, main verbs,
 * adjectives, adverbs) get stressed in natural American English rhythm;
 * function words (articles, prepositions, pronouns, conjunctions, auxiliary
 * verbs) reduce and de-stress. This is the standard content/function
 * distinction taught in accent-reduction coaching (Rachel's English and
 * similar channels mark exactly this) - not full syllable-level dictionary
 * stress (which needs CMU-dict stress digits + syllabification, a bigger
 * scope), but the single biggest lever for rhythm, and enough to visually
 * show which words to punch vs. swallow while shadowing.
 *
 * A first-pass heuristic list, same spirit as backend/app/services/phoneme/
 * phone_map.py's documented rule table - not exhaustive, but covers the
 * common cases.
 */
const FUNCTION_WORDS = new Set([
  // articles
  "a", "an", "the",
  // personal pronouns
  "i", "you", "he", "she", "it", "we", "they", "me", "him", "her", "us", "them",
  // possessive pronouns/adjectives
  "my", "your", "his", "its", "our", "their", "mine", "yours", "hers", "ours", "theirs",
  // relative/demonstrative pronouns (usually unstressed in connected speech)
  "that", "which", "who", "whom", "whose", "this", "these", "those",
  // prepositions
  "in", "on", "at", "to", "for", "of", "with", "from", "by", "about", "into", "onto",
  "over", "under", "through", "between", "during", "before", "after", "above", "below",
  "across", "along", "around", "behind", "beside", "near", "without", "within", "up", "out",
  // conjunctions
  "and", "but", "or", "so", "because", "although", "though", "while", "if", "unless",
  "since", "as", "than", "yet", "nor",
  // auxiliary/modal verbs
  "am", "is", "are", "was", "were", "be", "been", "being", "do", "does", "did",
  "have", "has", "had", "will", "would", "shall", "should", "can", "could", "may", "might", "must",
  // commonly-reduced adverbs/particles - not a full category the way
  // prepositions/pronouns are, but "just" specifically is reduced in
  // natural speech often enough ("just in time", "just kidding") that
  // leaving it as a default-stressed content word was a real miss
  "just",
  // contractions (tokenized without the apostrophe's second half, so just the stem matters)
  "don't", "doesn't", "didn't", "isn't", "aren't", "wasn't", "weren't", "haven't", "hasn't",
  "hadn't", "won't", "wouldn't", "shouldn't", "couldn't", "can't", "mustn't",
  "i'm", "you're", "he's", "she's", "it's", "we're", "they're",
  "i've", "you've", "we've", "they've",
  "i'll", "you'll", "he'll", "she'll", "we'll", "they'll",
  "i'd", "you'd", "he'd", "she'd", "we'd", "they'd",
  "there's", "that's", "what's", "who's",
]);

export interface StressedWord {
  text: string;
  stressed: boolean;
}

/** The reference word "current" at `currentTime`: the last word whose
 * start has been reached, sticky through inter-word gaps and trailing
 * silence at the end of the clip (Piper's own --sentence_silence padding
 * means currentTime sits past every word's `end` once playback finishes -
 * a strict "inside this word's window" check would match nothing there,
 * which is exactly why the highlight was reverting to blank after playback
 * ended instead of staying on the last word). Null only before the first
 * word starts. Shared by StressedPassage's live highlight and
 * LiveReferenceGraph's word label/hover tooltip, so all three agree. */
export function wordAtTime<T extends { word: string; start: number; end: number }>(
  words: T[] | undefined,
  currentTime: number | undefined
): T | null {
  if (!words || currentTime === undefined) return null;
  let current: T | null = null;
  for (const w of words) {
    if (w.start > currentTime) break;
    current = w;
  }
  return current;
}

/** Splits `text` into word/non-word tokens (mirrors AnnotatedPassage's
 * tokenizer) and classifies each word token as stressed or not. */
export function classifyStress(text: string): { token: string; isWord: boolean; stressed: boolean }[] {
  const tokens = text.match(/[A-Za-z']+|[^A-Za-z']+/g) ?? [];
  return tokens.map((token) => {
    const isWord = /[A-Za-z]/.test(token);
    if (!isWord) return { token, isWord: false, stressed: false };
    const stressed = !FUNCTION_WORDS.has(token.toLowerCase());
    return { token, isWord: true, stressed };
  });
}
