import { useEffect, useMemo } from "react";

interface AudioPlayerProps {
  blob: Blob | null;
}

/** Plays back a locally-recorded Blob via a native <audio> element. */
export function AudioPlayer({ blob }: AudioPlayerProps) {
  const url = useMemo(() => (blob ? URL.createObjectURL(blob) : null), [blob]);

  useEffect(() => {
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [url]);

  if (!url) return null;

  return (
    <audio
      controls
      src={url}
      className="w-full"
      aria-label="Playback of your recording"
    />
  );
}
