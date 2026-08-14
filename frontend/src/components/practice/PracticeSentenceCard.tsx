import { useSpeak } from "../../hooks/useSpeak";

interface PracticeSentenceCardProps {
  sentence: string;
}

export function PracticeSentenceCard({ sentence }: PracticeSentenceCardProps) {
  const { speak, isSupported, isLoading } = useSpeak();

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center gap-2">
        <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
          Practice sentence
        </h3>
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
      <p className="mt-2 text-lg font-medium text-slate-900">"{sentence}"</p>
    </div>
  );
}
