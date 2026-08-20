/**
 * Parses a YouTube video ID out of any common URL shape a user might paste
 * (watch?v=, youtu.be/, embed/, shorts/), or accepts a bare 11-char ID
 * directly. Returns null if nothing recognizable was found - callers should
 * treat that as "don't show an embed," not throw.
 */
export function parseYouTubeId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  const idPattern = /^[A-Za-z0-9_-]{11}$/;
  if (idPattern.test(trimmed)) return trimmed;

  try {
    const url = new URL(trimmed);
    if (url.hostname.includes("youtu.be")) {
      const id = url.pathname.slice(1).split("/")[0];
      return idPattern.test(id) ? id : null;
    }
    if (url.hostname.includes("youtube.com")) {
      const vParam = url.searchParams.get("v");
      if (vParam && idPattern.test(vParam)) return vParam;
      const match = url.pathname.match(/\/(embed|shorts)\/([A-Za-z0-9_-]{11})/);
      if (match) return match[2];
    }
  } catch {
    return null;
  }

  return null;
}

/** youtube-nocookie.com avoids setting tracking cookies until the viewer
 * actually presses play - a small privacy-friendlier default for an embed
 * that may sit unplayed on the page. */
export function youtubeEmbedUrl(videoId: string): string {
  return `https://www.youtube-nocookie.com/embed/${videoId}`;
}

export function youtubeSearchUrl(query: string): string {
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;
}
