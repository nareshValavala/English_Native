/**
 * Prompt passages for the Record page — paragraphs (roughly 20-35 seconds of
 * natural speech, ~70-110 words) rather than single sentences. Longer
 * connected speech gives the rhythm/pause/linking analysis
 * (`backend/app/services/prosody.py`) far more signal than one short
 * sentence can, and each one is written to hit a spread of the tracked
 * accent categories (W/V, TH, American R, T-flap, target vowels, schwa).
 *
 * Selection is a shuffle bag (`randomPromptSentence`), not plain
 * `Math.random()` - with a smallish fixed pool, uniform random repeats
 * often enough to feel like "the same one keeps coming up." A shuffle bag
 * guarantees every paragraph is seen once before any repeat.
 */
export const PROMPT_SENTENCES: string[] = [
  "Robert works downtown near the harbor. Every Wednesday, he walks through the park before work, thinking about the weather and watching the world wake up around him. By the time he reaches the office, he's usually already planning where to get lunch, though he rarely follows through on his own plans.",
  "Think about a typical Saturday afternoon. A little cat sat quietly on a table, while three thoughtful children practiced their letters and talked about the alphabet. Their mother watched from the kitchen, smiling at how seriously they took the whole thing, even though none of them could sit still for more than a minute.",
  "Robert thought carefully before ordering water at the restaurant. The waiter recommended a better option, so Robert asked for a bottle of sparkling water instead. Later, he wrote a short letter to his brother about the wonderful weather in autumn, mentioning how the leaves had already started turning near the river behind his apartment.",
  "On a typical morning, I usually wake up around seven, make a cup of coffee, and quickly check the weather before heading to work. Sometimes traffic is terrible, but I try to stay calm and listen to music while driving through the city. By the time I get to the office, I've usually forgotten whatever I was worried about.",
  "My father parked the car near the market and bought a bag of apples. Then we walked back home and talked about our plans for the weekend, wondering whether the weather would hold up for the picnic we'd been planning for nearly three weeks with the rest of the family.",
  "Last winter, my sister and I decided to learn how to bake bread from scratch. The first few loaves came out flatter than we expected, but after watching several videos and asking our grandmother for advice, we finally figured out the right amount of water and yeast. Now it's become a Sunday morning tradition.",
  "The weather forecast said it would rain all weekend, so we rearranged our plans and stayed inside instead. We watched three different movies, tried a new recipe for vegetable soup, and spent an hour rearranging the bookshelf in the living room, which had needed organizing for longer than either of us wanted to admit.",
  "Whenever Victor visits his grandmother, he brings a bottle of her favorite juice and a bag of oranges from the market downtown. She always thanks him twice, once when he arrives and again before he leaves, and every single time she insists he take some leftovers home with him.",
  "Three brothers grew up in a small town where everybody knew each other's business. Their father ran the local hardware store, and their mother taught third grade at the elementary school just around the corner. Even now, decades later, they still get together every other Thursday to talk about everything and nothing.",
  "It took Theresa nearly two hours to get through traffic on her way to the theater, but she arrived just in time to find her seat before the lights went down. Afterward, she and her friends walked to a nearby restaurant to talk about the performance over a late dinner.",
  "The children spent the entire afternoon building a fort out of blankets and pillows in the living room, insisting that nobody else was allowed inside without a secret password. Their father played along for nearly an hour before finally admitting he couldn't remember what the password even was.",
  "Every autumn, our neighborhood organizes a small gathering where everyone brings something they've grown or made themselves. Last year there were pumpkins, homemade bread, and jars of blackberry jam, and this year somebody is already talking about entering a pie contest with a recipe passed down from their grandmother.",
  "When the power went out during the thunderstorm, we lit a few candles and told stories until it came back on nearly three hours later. Nobody seemed to mind much, since it gave us an excuse to put away our phones and actually talk to each other for once.",
  "Walter spent the whole summer renovating an old wooden boat he'd found abandoned near the harbor. His neighbors thought he was wasting his time, but by the end of August he had it floating again, and now he takes it out on the water almost every weekend with his two daughters.",
  "The train was running about twenty minutes late, so I sat on the platform reading while I waited, occasionally glancing up at the departures board. A woman nearby was humming quietly to herself, and somewhere further down the platform, someone's water bottle rolled off a bench and rattled all the way to the tracks.",
];

const HISTORY_KEY = "accent-coach:prompt-shuffle-history";
const HISTORY_LIMIT = PROMPT_SENTENCES.length - 1;

function readHistory(): number[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((n) => typeof n === "number") : [];
  } catch {
    return [];
  }
}

function writeHistory(history: number[]): void {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
  } catch {
    // localStorage unavailable (private browsing, etc.) - fall back to plain
    // random each call, which still works, just without the no-repeat guarantee.
  }
}

/**
 * Picks a paragraph that hasn't been shown in the last `HISTORY_LIMIT`
 * picks (i.e. every other paragraph in the pool), so clicking "new prompt"
 * repeatedly cycles through the full set before anything repeats, instead
 * of plain `Math.random()`'s frequent near-term repeats.
 */
export function randomPromptSentence(): string {
  const history = readHistory();
  const available = PROMPT_SENTENCES.map((_, i) => i).filter((i) => !history.includes(i));
  const pool = available.length > 0 ? available : PROMPT_SENTENCES.map((_, i) => i);

  const index = pool[Math.floor(Math.random() * pool.length)];
  writeHistory([...history, index].slice(-HISTORY_LIMIT));
  return PROMPT_SENTENCES[index];
}
