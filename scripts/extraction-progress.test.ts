import assert from "node:assert/strict";
import test from "node:test";
import { mapDeckProgress } from "../src/lib/deck-progress.ts";

test("groups model loading and audio reading into the steady Prepare phase", () => {
  const progress = mapDeckProgress("processing", "read_audio");

  assert.equal(progress.activePhase, "prepare");
  assert.deepEqual(progress.phases, [
    { id: "prepare", label: "Prepare", state: "active" },
    { id: "separate", label: "Separate", state: "pending" },
    { id: "export", label: "Export", state: "pending" },
  ]);
  assert.equal(progress.detail, "Reading and analyzing audio");
  assert.equal(progress.percent, undefined);
});

test("uses chunk progress only for the scoped Separate phase", () => {
  const progress = mapDeckProgress("processing", "chunks", 42);

  assert.equal(progress.activePhase, "separate");
  assert.equal(progress.percent, 42);
  assert.equal(progress.detail, "Separating audio into stems");
});

test("does not present each stem's writing percent as global progress", () => {
  const progress = mapDeckProgress("writing", "writing", 73, "vocals");

  assert.equal(progress.activePhase, "export");
  assert.equal(progress.percent, undefined);
  assert.equal(progress.detail, "Writing vocals stem");
});

test("marks completed phases without moving back to an earlier phase", () => {
  const sequence = [
    ["processing", "", undefined, "prepare", undefined],
    ["processing", "read_audio", undefined, "prepare", undefined],
    ["processing", "resolve_model", undefined, "prepare", undefined],
    ["downloading", "resolve_model", 36, "prepare", 36],
    ["processing", "engine_preload", undefined, "prepare", undefined],
    ["processing", "infer", undefined, "separate", undefined],
    ["processing", "infer", 58, "separate", 58],
    ["processing", "write_stems", undefined, "export", undefined],
    ["writing", "write_stems", 70, "export", undefined],
    ["writing", "write_stems", 3, "export", undefined],
    ["processing", "finalize", undefined, "export", undefined],
  ] as const;

  for (const [status, stage, raw, phase, scoped] of sequence) {
    const progress = mapDeckProgress(status, stage, raw);
    assert.equal(progress.activePhase, phase, `${status}: ${stage}`);
    assert.equal(progress.percent, scoped, `${status}: ${stage}`);
  }

  const progress = mapDeckProgress("processing", "finalize");
  assert.equal(progress.activePhase, "export");
  assert.deepEqual(progress.phases.map(({ id, state }) => ({ id, state })), [
    { id: "prepare", state: "complete" },
    { id: "separate", state: "complete" },
    { id: "export", state: "active" },
  ]);
});
