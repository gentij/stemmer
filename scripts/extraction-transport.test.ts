import assert from "node:assert/strict";
import test from "node:test";
import { transportShortcut } from "../src/lib/transport-shortcuts.ts";

test("Space toggles playback and arrows seek", () => {
  assert.equal(transportShortcut({ key: " " }), "toggle");
  assert.equal(transportShortcut({ key: "ArrowLeft" }), "back");
  assert.equal(transportShortcut({ key: "ArrowRight" }), "forward");
  assert.equal(transportShortcut({ key: "Enter" }), null);
});

test("transport leaves modified, repeated, composed, and already handled keys alone", () => {
  for (const option of ["metaKey", "ctrlKey", "altKey", "shiftKey", "repeat", "isComposing", "defaultPrevented"] as const) {
    assert.equal(transportShortcut({ key: " ", [option]: true }), null, option);
  }
});
