import assert from "node:assert/strict";
import test from "node:test";
import { formatClockInput, parseClockInput, validateExtractionRange } from "../src/lib/extraction-validation.ts";

test("accepts precise clock times without a 30-second limit", () => {
  assert.equal(parseClockInput("01:02"), 62_000);
  assert.equal(parseClockInput("1:01:02"), 3_662_000);
  assert.equal(parseClockInput("00:01.5"), 1_500);
  assert.equal(parseClockInput("00:01.050"), 1_050);
  assert.equal(parseClockInput("1:00:00.001"), 3_600_001);
  assert.equal(formatClockInput(12_345), "00:12.345");
  assert.equal(validateExtractionRange({ startMs: 12_345, endMs: 62_000 }, 62_000), null);
});

test("rejects malformed times, inverted ranges, and requests beyond the source", () => {
  for (const value of ["bad", "10:60", "1:00.0001", "100000000000:00:00"]) {
    assert.equal(parseClockInput(value), null);
  }
  assert.equal(validateExtractionRange(null, 0), null);
  assert.equal(validateExtractionRange({ startMs: 20_000, endMs: 10_000 }, 100_000), "End time must be after start time.");
  assert.equal(validateExtractionRange({ startMs: 20_000, endMs: 100_001 }, 100_000), "The range must stay within the track.");
});
