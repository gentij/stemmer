export interface EditorTime {
  hours: string;
  minutes: string;
  seconds: string;
  milliseconds: string;
}

export interface TimeSegmentInput {
  inputType: string | undefined;
  data: string | null;
  selectionStart: number | null;
  selectionEnd: number | null;
  valueLength: number;
  nextValue: string;
  length: number;
  maximum: number;
}

export function shouldAdvanceTimeSegment(input: TimeSegmentInput): boolean {
  return input.inputType === "insertText" &&
    input.data !== null &&
    /^\d$/.test(input.data) &&
    input.selectionStart === input.selectionEnd &&
    input.valueLength < input.length &&
    input.nextValue.length === input.length &&
    Number(input.nextValue) <= input.maximum;
}

export function sanitizeTimeSegment(
  value: string,
  length: number,
  fallback = "0",
  maximum = Number.POSITIVE_INFINITY,
): string {
  const digits = value.replace(/\D/g, "").slice(0, length);
  if (!digits) return fallback.padStart(length, "0").slice(-length);
  return Number(digits) > maximum ? String(maximum) : digits;
}

export function clampExtractionRange(
  range: { startMs: number; endMs: number },
  endpoint: "start" | "end",
  value: number,
  durationMs: number,
): { startMs: number; endMs: number } {
  return endpoint === "start"
    ? { ...range, startMs: Math.min(Math.max(0, value), range.endMs - 1) }
    : { ...range, endMs: Math.min(Math.max(range.startMs + 1, value), durationMs) };
}

export function formatEditorTime(milliseconds: number): EditorTime {
  const total = Math.max(0, Math.floor(Number.isFinite(milliseconds) ? milliseconds : 0));
  const totalSeconds = Math.floor(total / 1000);
  return {
    hours: String(Math.floor(totalSeconds / 3600)).padStart(2, "0"),
    minutes: String(Math.floor((totalSeconds % 3600) / 60)).padStart(2, "0"),
    seconds: String(totalSeconds % 60).padStart(2, "0"),
    milliseconds: String(total % 1000).padStart(3, "0"),
  };
}
