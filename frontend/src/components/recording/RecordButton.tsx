interface RecordButtonProps {
  isRecording: boolean;
  onStart: () => void;
  onStop: () => void;
  disabled?: boolean;
}

/** Big Start/Stop record button. */
export function RecordButton({
  isRecording,
  onStart,
  onStop,
  disabled,
}: RecordButtonProps) {
  return (
    <button
      type="button"
      onClick={isRecording ? onStop : onStart}
      disabled={disabled}
      className={`flex h-32 w-32 items-center justify-center rounded-full text-base font-semibold text-white shadow-lg transition-transform active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 ${
        isRecording
          ? "animate-pulse bg-red-600 hover:bg-red-700"
          : "bg-indigo-600 hover:bg-indigo-700"
      }`}
    >
      {isRecording ? "Stop" : "Start"}
    </button>
  );
}
