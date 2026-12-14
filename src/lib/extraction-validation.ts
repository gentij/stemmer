import type { ExtractionRange } from "@/types/extraction";

export function parseClockInput(value: string): number | null {
  const match = value.trim().match(/^(?:(\d+):)?([0-5]?\d):([0-5]\d)(?:\.(\d{1,3}))?$/);
  if (!match) return null;
  const hours = Number(match[1] ?? 0);
  const minutes = Number(match[2]);
  const seconds = Number(match[3]);
  const milliseconds = Number((match[4] ?? "").padEnd(3, "0") || 0);
  const total = ((hours * 3600 + minutes * 60 + seconds) * 1000) + milliseconds;
  return Number.isSafeInteger(total) ? total : null;
}

export function formatClockInput(milliseconds: number): string {
  const safeMilliseconds = Number.isSafeInteger(milliseconds) ? Math.max(0, milliseconds) : 0;
  const totalSeconds = Math.floor(safeMilliseconds / 1000);
  const remainder = safeMilliseconds % 1000;
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return `${hours > 0 ? `${hours}:` : ""}${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}${remainder ? `.${String(remainder).padStart(3, "0")}` : ""}`;
}

export function validateExtractionRange(
  range: ExtractionRange | null,
  durationMs: number,
): string | null {
  if (!range) return null;
  if (!Number.isSafeInteger(durationMs) || durationMs <= 0) return "Track duration is unavailable.";
  if (!Number.isSafeInteger(range.startMs) || !Number.isSafeInteger(range.endMs)) return "Enter a valid start and end time.";
  if (range.startMs < 0 || range.endMs > durationMs) return "The range must stay within the track.";
  if (range.startMs >= range.endMs) return "End time must be after start time.";
  return null;
}
