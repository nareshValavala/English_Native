/**
 * Picks the best MediaRecorder mimeType this browser supports.
 *
 * Chrome/Edge can't emit WAV natively via MediaRecorder — we record
 * whatever the browser supports and let the backend convert to canonical
 * WAV server-side (see backend/app/utils/audio.py convert_to_wav).
 */
export function pickSupportedMimeType(): string {
  const candidates = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4"];

  if (typeof MediaRecorder === "undefined" || !MediaRecorder.isTypeSupported) {
    return "";
  }

  for (const candidate of candidates) {
    if (MediaRecorder.isTypeSupported(candidate)) {
      return candidate;
    }
  }

  return "";
}

/** Same idea as pickSupportedMimeType(), but for video+audio capture
 * (shadowing's recorded attempt). */
export function pickSupportedVideoMimeType(): string {
  const candidates = [
    "video/webm;codecs=vp9,opus",
    "video/webm;codecs=vp8,opus",
    "video/webm",
    "video/mp4",
  ];

  if (typeof MediaRecorder === "undefined" || !MediaRecorder.isTypeSupported) {
    return "";
  }

  for (const candidate of candidates) {
    if (MediaRecorder.isTypeSupported(candidate)) {
      return candidate;
    }
  }

  return "";
}

/** Best-effort file extension to pair with a MediaRecorder mimeType. */
export function extensionForMimeType(mimeType: string): string {
  if (mimeType.includes("webm")) return "webm";
  if (mimeType.includes("mp4")) return "mp4";
  if (mimeType.includes("ogg")) return "ogg";
  return "webm";
}
