import assert from "node:assert/strict";
import test from "node:test";
import {
  clampExtractionRange,
  formatEditorTime,
  sanitizeTimeSegment,
  shouldAdvanceTimeSegment,
} from "../src/lib/extraction-range-editor.ts";

test("sanitizes numeric segments without exposing non-digits", () => {
  assert.equal(sanitizeTimeSegment("a1:2", 2), "12");
  assert.equal(sanitizeTimeSegment("999", 2), "99");
  assert.equal(sanitizeTimeSegment("99", 2, "0", 59), "59");
  assert.equal(sanitizeTimeSegment("", 2, "07"), "07");
});

test("keeps a section inside the track with at least one millisecond", () => {
  assert.deepEqual(clampExtractionRange({ startMs: 0, endMs: 1 }, "start", -20, 5), {
    startMs: 0,
    endMs: 1,
  });
  assert.deepEqual(clampExtractionRange({ startMs: 4, endMs: 5 }, "end", 100, 5), {
    startMs: 4,
    endMs: 5,
  });
});

test("editing one cue does not move the opposite endpoint", () => {
  const range = { startMs: 1234, endMs: 2234 };
  assert.deepEqual(clampExtractionRange(range, "start", 3000, 5000), {
    startMs: 2233,
    endMs: 2234,
  });
  assert.deepEqual(clampExtractionRange(range, "end", 1000, 5000), {
    startMs: 1234,
    endMs: 1235,
  });
});

test("formats fractional-second track ends exactly to milliseconds", () => {
  assert.deepEqual(formatEditorTime(3_661_005), {
    hours: "01",
    minutes: "01",
    seconds: "01",
    milliseconds: "005",
  });
});

test("advances only after ordinary typing genuinely fills a segment", () => {
  assert.equal(shouldAdvanceTimeSegment({
    inputType: "insertText",
    data: "2",
    selectionStart: 1,
    selectionEnd: 1,
    valueLength: 1,
    nextValue: "02",
    length: 2,
    maximum: 59,
  }), true);
  assert.equal(shouldAdvanceTimeSegment({
    inputType: "insertText",
    data: "2",
    selectionStart: 0,
    selectionEnd: 2,
    valueLength: 2,
    nextValue: "2",
    length: 2,
    maximum: 59,
  }), false);
  assert.equal(shouldAdvanceTimeSegment({
    inputType: "insertFromPaste",
    data: "12",
    selectionStart: 1,
    selectionEnd: 1,
    valueLength: 1,
    nextValue: "12",
    length: 2,
    maximum: 59,
  }), false);
  assert.equal(shouldAdvanceTimeSegment({
    inputType: "insertText",
    data: "x",
    selectionStart: 1,
    selectionEnd: 1,
    valueLength: 1,
    nextValue: "1",
    length: 2,
    maximum: 59,
  }), false);
  assert.equal(shouldAdvanceTimeSegment({
    inputType: "insertText",
    data: "9",
    selectionStart: 1,
    selectionEnd: 1,
    valueLength: 1,
    nextValue: "99",
    length: 2,
    maximum: 59,
  }), false);
});
