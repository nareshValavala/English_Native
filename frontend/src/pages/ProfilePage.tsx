import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getAccentProfile } from "../api/profile";
import { deleteAllRecordings } from "../api/recordings";
import { PageContainer } from "../components/layout/PageContainer";
import { useSpeak } from "../hooks/useSpeak";

export function ProfilePage() {
  const { data: profile, isLoading, isError } = useQuery({
    queryKey: ["accent-profile"],
    queryFn: getAccentProfile,
  });
  const { speak, isSupported: canSpeak, isLoading: isSpeaking } = useSpeak();
  const queryClient = useQueryClient();
  const [confirmingReset, setConfirmingReset] = useState(false);
  const [isResetting, setIsResetting] = useState(false);

  async function resetAllData() {
    setIsResetting(true);
    try {
      await deleteAllRecordings();
      // Every page's cached data derives from recordings - drop it all
      // rather than trying to enumerate every affected query key.
      await queryClient.invalidateQueries();
      setConfirmingReset(false);
    } finally {
      setIsResetting(false);
    }
  }

  return (
    <PageContainer>
      <div className="space-y-6">
        <h1 className="text-2xl font-semibold text-slate-900">
          My Accent Profile
        </h1>

        {isLoading && <p className="text-slate-500">Loading…</p>}
        {isError && (
          <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
            Could not load your accent profile.
          </p>
        )}

        {profile && !profile.available && (
          <div className="rounded-lg border border-slate-200 bg-white p-8 text-center shadow-sm">
            <p className="text-4xl font-bold text-slate-300">
              {profile.recordings_count} / {profile.needed}
            </p>
            <p className="mt-2 font-medium text-slate-700">
              Keep going! Your Accent Profile unlocks after {profile.needed}{" "}
              completed recordings.
            </p>
            <div className="mx-auto mt-4 h-2 w-full max-w-xs overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-indigo-600 transition-all"
                style={{
                  width: `${Math.min(
                    100,
                    (profile.recordings_count / profile.needed) * 100
                  )}%`,
                }}
              />
            </div>
          </div>
        )}

        {profile && profile.available && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-emerald-600">
                Strengths
              </h2>
              {profile.strengths.length > 0 ? (
                <ul className="mt-2 list-inside list-disc space-y-1 text-slate-700">
                  {profile.strengths.map((strength) => (
                    <li key={strength}>{strength}</li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-sm text-slate-500">None yet.</p>
              )}
            </div>

            <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-red-600">
                Weaknesses
              </h2>
              {profile.weaknesses.length > 0 ? (
                <ul className="mt-2 list-inside list-disc space-y-1 text-slate-700">
                  {profile.weaknesses.map((weakness) => (
                    <li key={weakness}>{weakness}</li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-sm text-slate-500">None yet.</p>
              )}
            </div>

            <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm sm:col-span-2">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
                Your Practice Words
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Your own recurring problem words, pulled from everything you've recorded so
                far — not generic examples.
              </p>
              {profile.practice_words.length > 0 ? (
                <ul className="mt-3 divide-y divide-slate-100">
                  {profile.practice_words.map((entry) => (
                    <li
                      key={`${entry.word}-${entry.category}`}
                      className="flex items-center justify-between gap-3 py-2"
                    >
                      <div>
                        <span className="font-medium text-slate-900">{entry.word}</span>
                        <span className="ml-2 text-sm text-slate-500">
                          {entry.category_display_name} · flagged {entry.times_flagged}×
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-red-600">
                          {Math.round(entry.avg_severity_score)}%
                        </span>
                        {canSpeak && (
                          <button
                            type="button"
                            onClick={() => speak(entry.word)}
                            disabled={isSpeaking}
                            title="Listen to an American English voice say this"
                            className="rounded-full border border-slate-300 px-2 py-0.5 text-xs font-medium text-slate-600 hover:bg-slate-100 disabled:opacity-50"
                          >
                            🔊
                          </button>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-sm text-slate-500">
                  No recurring problem words yet — nice work.
                </p>
              )}
            </div>
          </div>
        )}

        <div className="rounded-lg border border-red-200 bg-red-50 p-5">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-red-700">
            Danger Zone
          </h2>
          <p className="mt-1 text-sm text-red-900">
            Permanently deletes every recording, its audio, and all scored issues — your
            Accent Profile, History, and lesson mastery progress all reset to empty. This
            can't be undone.
          </p>
          {!confirmingReset ? (
            <button
              type="button"
              onClick={() => setConfirmingReset(true)}
              className="mt-3 rounded-md border border-red-300 bg-white px-3 py-1.5 text-sm font-medium text-red-700 hover:bg-red-100"
            >
              Reset all data
            </button>
          ) : (
            <div className="mt-3 flex items-center gap-2">
              <button
                type="button"
                onClick={resetAllData}
                disabled={isResetting}
                className="rounded-md bg-red-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
              >
                {isResetting ? "Deleting…" : "Yes, delete everything"}
              </button>
              <button
                type="button"
                onClick={() => setConfirmingReset(false)}
                disabled={isResetting}
                className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-100 disabled:opacity-50"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>
    </PageContainer>
  );
}
