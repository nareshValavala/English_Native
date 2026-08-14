import { useSpeak } from "../../hooks/useSpeak";

interface PromptSentenceCardProps {
  sentence: string;
  editable?: boolean;
  onChange?: (value: string) => void;
}

/** Displays the sentence the user should read aloud, with an optional
 * "Listen" button (browser TTS) so they can hear an American voice say it
 * first, and an optional editable mode for pasting a custom sentence. */
export function PromptSentenceCard({ sentence, editable, onChange }: PromptSentenceCardProps) {
  const { speak, isSupported, isLoading } = useSpeak();

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-6 text-center shadow-sm">
      <div className="mb-2 flex items-center justify-center gap-2">
        <p className="text-sm font-medium uppercase tracking-wide text-slate-500">
          {editable ? "Type or paste your own passage" : "Read this passage naturally"}
        </p>
        {isSupported && sentence.trim() && (
          <button
            type="button"
            onClick={() => speak(sentence)}
            disabled={isLoading}
            title="Listen to an American English voice say this"
            className="rounded-full border border-slate-300 px-2 py-0.5 text-xs font-medium text-slate-600 hover:bg-slate-100 disabled:opacity-50"
          >
            {isLoading ? "🔊 …" : "🔊 Listen"}
          </button>
        )}
      </div>

      {editable ? (
        <textarea
          value={sentence}
          onChange={(e) => onChange?.(e.target.value)}
          rows={4}
          placeholder="Type or paste a passage (a paragraph reads best — aim for 10-20 seconds of speech)…"
          className="w-full resize-none rounded-md border border-slate-300 p-2 text-center text-lg font-medium text-slate-900 focus:border-indigo-500 focus:outline-none"
        />
      ) : (
        <p className="text-xl font-medium text-slate-900">"{sentence}"</p>
      )}
    </div>
  );
}
