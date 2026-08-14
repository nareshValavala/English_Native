import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { getSounds } from "../api/sounds";
import { PageContainer } from "../components/layout/PageContainer";
import { useSpeak } from "../hooks/useSpeak";
import {
  VOWELS,
  DIPHTHONGS,
  CONSONANTS,
  vowelArticulation,
  consonantArticulation,
  type Vowel,
  type Consonant,
} from "../lib/phonemeReference";
import { VowelChart } from "../components/sounds/VowelChart";
import { ConsonantChart } from "../components/sounds/ConsonantChart";
import { MouthDiagram } from "../components/sounds/MouthDiagram";
import { SagittalCrossfade } from "../components/sounds/SagittalCrossfade";
import { VISEME_ARTICULATION } from "../lib/visemes";

type Selected = { kind: "vowel"; data: Vowel } | { kind: "consonant"; data: Consonant } | null;

// Sounds American's channel ID (youtube.com/channel/UC-MSYk9R94F3TMuKAnQ7dDg) -
// a free, dedicated American English pronunciation channel. Rather than
// hardcode/guess individual video IDs per phoneme (which would go stale and
// can't be verified as current for all ~40 sounds), this uses YouTube's own
// channel-scoped search URL - a real, standard YouTube URL pattern - so
// results are biased toward their videos specifically without fabricating
// a link to any one unverified video.
const SOUNDS_AMERICAN_CHANNEL_ID = "UC-MSYk9R94F3TMuKAnQ7dDg";

/** Search within the Sounds American channel for real speakers
 * demonstrating a sound. Opens in a new tab, entirely optional. */
function youtubeSearchUrl(sound: { ipa: string; examples: string[] }): string {
  const query = `${sound.ipa} sound ${sound.examples[0] ?? ""}`;
  return `https://www.youtube.com/channel/${SOUNDS_AMERICAN_CHANNEL_ID}/search?query=${encodeURIComponent(query)}`;
}

/** A from-the-ground-up reference of every American English sound — the
 * complete vowel/consonant inventory (not just the subset this app scores),
 * visualized the standard way (IPA vowel trapezoid by tongue height/
 * backness, consonant table by place/manner of articulation), a schematic
 * mouth/throat diagram showing tongue position and voicing, plus the
 * existing example-word listing for the categories actually scored.
 * Clicking any sound auto-plays it as a genuinely isolated clip - since no
 * TTS engine can say a bare phoneme on its own, this synthesizes a real word
 * known to contain the sound and clips out just that phoneme's audio
 * server-side (see backend/app/services/phoneme_isolation.py), rather than
 * asking the TTS engine for a nonsense spelling. "Hear it in words" below
 * plays the full real words instead, for context. */
export function SoundsPage() {
  const { data: groups, isLoading, isError } = useQuery({
    queryKey: ["sounds"],
    queryFn: getSounds,
  });
  const { speak, speakIsolated, isLoading: isSpeaking, currentViseme, isPlaying } = useSpeak();
  const [selected, setSelected] = useState<Selected>(null);

  function candidateWords(data: { isolated: string; examples: string[] }): string[] {
    return [data.isolated, ...data.examples.filter((w) => w !== data.isolated)];
  }

  function selectAndPlay(next: Selected) {
    setSelected(next);
    if (next) speakIsolated(candidateWords(next.data), next.data.ipa);
  }

  const staticArticulation =
    selected?.kind === "vowel"
      ? vowelArticulation(selected.data)
      : selected?.kind === "consonant"
        ? consonantArticulation(selected.data)
        : null;

  // While a Rhubarb-analyzed viseme timeline is actively playing, animate
  // the diagram along the real mouth-shape sequence instead of showing the
  // static selected-phoneme position — this is what makes "Listen" move the
  // mouth in sync with the audio, not just illustrate a fixed target shape.
  const articulation = currentViseme
    ? (VISEME_ARTICULATION[currentViseme] ?? staticArticulation)
    : staticArticulation;

  return (
    <PageContainer>
      <div className="space-y-8">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Sounds</h1>
          <p className="mt-1 text-slate-500">
            The complete American English sound system, visualized — not just the ones flagged
            in your own recordings. Click any sound to hear it and see how it's made. Indigo
            marks the sounds this app actually scores; everything else is here for reference.
          </p>
        </div>

        <div>
          <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-500">
            Vowels &amp; Diphthongs
          </h2>
          <VowelChart
            vowels={VOWELS}
            selected={selected?.kind === "vowel" ? selected.data : null}
            onSelect={(v) => selectAndPlay({ kind: "vowel", data: v })}
          />
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            {DIPHTHONGS.map((d) => (
              <button
                key={d.ipa}
                type="button"
                onClick={() => speakIsolated(candidateWords(d), d.ipa)}
                disabled={isSpeaking}
                className="rounded-full border border-slate-300 bg-white px-3 py-1 text-sm text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                title={`glide: ${d.glide}`}
              >
                🔊 {d.ipa} <span className="text-slate-400">({d.examples[0]})</span>
              </button>
            ))}
          </div>
        </div>

        <div>
          <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-500">
            Consonants
          </h2>
          <ConsonantChart
            consonants={CONSONANTS}
            selected={selected?.kind === "consonant" ? selected.data : null}
            onSelect={(c) => selectAndPlay({ kind: "consonant", data: c })}
          />
        </div>

        {selected && articulation && (
          <div className="sticky top-4 z-10 rounded-lg border-2 border-indigo-200 bg-indigo-50 p-5 shadow-lg">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-[220px_1fr]">
              <div>
                {selected.data.sagittalImage ? (
                  <SagittalCrossfade
                    targetImage={selected.data.sagittalImage}
                    ipa={selected.data.ipa}
                    isPlaying={isPlaying}
                  />
                ) : (
                  <MouthDiagram
                    tongueFrontBack={articulation.tongueFrontBack}
                    tongueHeight={articulation.tongueHeight}
                    lipShape={articulation.lipShape}
                    voiced={selected.kind === "vowel" ? true : selected.data.voiced}
                    animating={isSpeaking}
                  />
                )}
              </div>

              <div>
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-lg font-semibold text-slate-900">
                    /{selected.data.ipa}/
                  </h3>
                  <div className="flex items-center gap-2">
                    <a
                      href={youtubeSearchUrl(selected.data)}
                      target="_blank"
                      rel="noopener noreferrer"
                      title="Search YouTube for real speakers demonstrating this sound (opens in a new tab)"
                      className="rounded-full border border-slate-300 px-3 py-1 text-sm font-medium text-slate-600 hover:bg-slate-100"
                    >
                      ▶️ Real voices
                    </a>
                    <button
                      type="button"
                      onClick={() => speakIsolated(candidateWords(selected.data), selected.data.ipa)}
                      disabled={isSpeaking}
                      className="rounded-full bg-indigo-600 px-3 py-1 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
                    >
                      {isSpeaking ? "🔊 …" : "🔊 Hear it again"}
                    </button>
                  </div>
                </div>
                <p className="mt-1 text-sm text-slate-600">
                  {selected.kind === "vowel"
                    ? `${selected.data.height}, ${selected.data.backness} vowel${selected.data.rounded ? ", rounded" : ""}`
                    : `${selected.data.voiced ? "voiced" : "voiceless"} ${selected.data.place} ${selected.data.manner}`}
                  <span className="ml-2 text-slate-400">(clipped from a correctly-pronounced word, not a synthesized isolated sound)</span>
                </p>
                {selected.data.note && (
                  <p className="mt-2 text-sm text-slate-700">{selected.data.note}</p>
                )}
                {selected.data.trackedCategory && (
                  <p className="mt-2 text-xs font-medium uppercase tracking-wide text-indigo-600">
                    Scored in your analysis
                  </p>
                )}

                <p className="mt-3 text-xs font-medium uppercase tracking-wide text-slate-500">
                  Hear it in words
                </p>
                <div className="mt-1 flex flex-wrap gap-2">
                  {selected.data.examples.map((word) => (
                    <button
                      key={word}
                      type="button"
                      onClick={() => speak(word)}
                      disabled={isSpeaking}
                      className="rounded-full border border-slate-300 bg-white px-2.5 py-1 text-sm text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                    >
                      🔊 {word}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        <div>
          <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-500">
            Categories Scored In Your Analysis
          </h2>
          <p className="mb-3 text-sm text-slate-500">
            The subset above that this app actually measures your recordings against, with
            practice words and drill sentences for each.
          </p>

          {isLoading && <p className="text-slate-500">Loading…</p>}
          {isError && (
            <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
              Could not load the sounds reference.
            </p>
          )}

          <div className="space-y-6">
            {groups?.map((group) => (
              <div key={group.group}>
                <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
                  {group.group}
                </h3>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {group.sounds.map((sound) => (
                    <div
                      key={sound.category}
                      className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm"
                    >
                      <h4 className="font-semibold text-slate-900">{sound.display_name}</h4>

                      {sound.practice_words.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-2">
                          {sound.practice_words.map((word) => (
                            <button
                              key={word}
                              type="button"
                              onClick={() => speak(word)}
                              disabled={isSpeaking}
                              className="rounded-full border border-slate-300 px-2.5 py-1 text-sm text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                            >
                              🔊 {word}
                            </button>
                          ))}
                        </div>
                      )}

                      {sound.practice_sentence && (
                        <button
                          type="button"
                          onClick={() => speak(sound.practice_sentence!)}
                          disabled={isSpeaking}
                          className="mt-2 flex items-center gap-1 text-sm italic text-slate-600 hover:text-indigo-600 disabled:opacity-50"
                        >
                          🔊 "{sound.practice_sentence}"
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </PageContainer>
  );
}
