import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { uploadRecording } from "../api/recordings";
import { AudioRecorder } from "../components/recording/AudioRecorder";
import { PromptSentenceCard } from "../components/recording/PromptSentenceCard";
import { PageContainer } from "../components/layout/PageContainer";
import { randomPromptSentence } from "../lib/promptSentences";

type Mode = "prompted" | "custom" | "freeTalk";

export function RecordPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>("prompted");
  const [promptSentence, setPromptSentence] = useState(() => randomPromptSentence());
  const [customText, setCustomText] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const effectivePromptText =
    mode === "prompted" ? promptSentence : mode === "custom" ? customText.trim() : "";

  async function handleAnalyze(blob: Blob) {
    setIsUploading(true);
    setUploadError(null);
    try {
      const response = await uploadRecording(blob, effectivePromptText);
      navigate(`/recordings/${response.id}`);
    } catch {
      setUploadError("Could not upload the recording. Is the backend running?");
      setIsUploading(false);
    }
  }

  return (
    <PageContainer>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Record</h1>
          <p className="mt-1 text-slate-500">
            {mode === "freeTalk"
              ? "Speak freely for 30-60 seconds — no script needed."
              : "Record yourself reading the passage below (aim for 10-20 seconds), then it's analyzed automatically."}
          </p>
        </div>

        <div className="flex justify-center gap-2 text-sm">
          {(
            [
              ["prompted", "Prompted passage"],
              ["custom", "Custom text"],
              ["freeTalk", "Free talk"],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => setMode(value)}
              className={`rounded-full px-3 py-1 font-medium transition-colors ${
                mode === value
                  ? "bg-indigo-600 text-white"
                  : "border border-slate-300 text-slate-600 hover:bg-slate-100"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {mode === "prompted" && (
          <>
            <PromptSentenceCard sentence={promptSentence} />
            <div className="text-center">
              <button
                type="button"
                onClick={() => setPromptSentence(randomPromptSentence())}
                className="text-sm font-medium text-indigo-600 hover:text-indigo-700"
              >
                Shuffle passage
              </button>
            </div>
          </>
        )}

        {mode === "custom" && (
          <PromptSentenceCard sentence={customText} editable onChange={setCustomText} />
        )}

        {mode === "freeTalk" && (
          <div className="rounded-lg border border-dashed border-slate-300 bg-white p-6 text-center text-slate-500">
            No script — talk about anything for 30-60 seconds. Feedback is scored against
            whatever you actually say.
          </div>
        )}

        <AudioRecorder onRecordingComplete={handleAnalyze}>
          {() => (
            <span className="text-sm text-slate-500">
              {isUploading ? "Uploading & analyzing…" : null}
            </span>
          )}
        </AudioRecorder>

        {uploadError && (
          <p className="rounded-md bg-red-50 px-3 py-2 text-center text-sm text-red-700">
            {uploadError}
          </p>
        )}
      </div>
    </PageContainer>
  );
}
