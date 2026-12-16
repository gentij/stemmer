import assert from "node:assert/strict";
import test from "node:test";
import { resolveObjectURL } from "node:buffer";
import { createPinia } from "pinia";
import { clearMocks, mockIPC } from "@tauri-apps/api/mocks";
import { useStemsAudioStore } from "../src/stores/stems-audio.store.ts";

class TestAudio extends EventTarget {
  currentTime = 0;
  duration = 5;
  volume = 1;
  muted = false;
  src = "";
  pauses = 0;
  readonly pendingPlays: (() => void)[] = [];

  play() {
    return new Promise<void>((resolve) => { this.pendingPlays.push(resolve); });
  }

  pause() { this.pauses++; }
  load() {}
  removeAttribute(name: string) { if (name === "src") this.src = ""; }
}

Object.defineProperty(globalThis, "window", {
  configurable: true,
  value: { crypto: globalThis.crypto },
});
Object.defineProperty(globalThis, "Audio", { configurable: true, value: TestAudio });

const exported = { stem: "drums", path: "/exports/song/song_frames-1-2_drums.wav" } as const;

test("drums-only extraction uses the actual path and drums drive the playback clock", async (t) => {
  const reads: string[] = [];
  mockIPC((command, args) => {
    assert.equal(command, "plugin:fs|read_file");
    reads.push((args as { path: string }).path);
    return [1, 2, 3];
  });
  t.after(clearMocks);
  const store = useStemsAudioStore(createPinia());
  t.after(() => store.reset());

  assert.equal(await store.loadStems([exported]), true);
  assert.deepEqual(reads, [exported.path]);
  assert.deepEqual(store.activeStemIds, ["drums"]);
  assert.equal(store.stems.vocals.audio, null);
  const audio = store.stems.drums.audio as unknown as TestAudio;
  audio.dispatchEvent(new Event("loadedmetadata"));
  const playback = store.play();
  audio.pendingPlays[0]();
  await playback;
  audio.currentTime = 2;
  audio.dispatchEvent(new Event("timeupdate"));
  assert.equal(store.currentTime, 2);
  audio.dispatchEvent(new Event("ended"));
  assert.equal(store.currentTime, 5);
  assert.equal(store.isPlaying, false);

  const url = audio.src;
  assert.ok(resolveObjectURL(url));
  store.reset();
  assert.equal(resolveObjectURL(url), undefined);
});

test("an old play promise cannot pause a newer play request on the same stem", async (t) => {
  mockIPC(() => [1, 2, 3]);
  t.after(clearMocks);
  const store = useStemsAudioStore(createPinia());
  t.after(() => store.reset());
  await store.loadStems([exported]);
  const audio = store.stems.drums.audio as unknown as TestAudio;

  const first = store.play();
  store.pause();
  const second = store.play();
  audio.pendingPlays[1]();
  await second;
  const pauses = audio.pauses;
  audio.pendingPlays[0]();
  await first;
  assert.equal(store.isPlaying, true);
  assert.equal(audio.pauses, pauses);
});
