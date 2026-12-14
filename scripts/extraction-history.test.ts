import assert from "node:assert/strict";
import test from "node:test";
import { recentFileKey, useRecentFiles } from "../src/composables/useRecentFiles.ts";

const source = "/music/song.wav";
const folder = "/exports/song";
const range = { startMs: 1_000, endMs: 2_000 };
const entry = { path: source, name: "song.wav", outputPath: folder, processedAt: 1 };

test("history key is order independent without conflating different stem paths", () => {
  const bass = { stem: "bass", path: "/exports/song/bass.wav" } as const;
  const drums = { stem: "drums", path: "/exports/song/drums.wav" } as const;
  assert.equal(
    recentFileKey({ ...entry, range, stems: [bass, drums] }),
    recentFileKey({ ...entry, range, stems: [drums, bass] }),
  );
  assert.notEqual(
    recentFileKey({ ...entry, range, stems: [bass, drums] }),
    recentFileKey({
      ...entry,
      range,
      stems: [{ stem: "bass", path: `${bass.path}|drums:${drums.path}` }],
    }),
  );
});

test("history preserves legacy and distinct extracts, but never reopens a broken section as a full split", () => {
  let stored = JSON.stringify([
    entry,
    { ...entry, path: "/music/broken.wav", range, stems: [] },
    { ...entry, path: "/music/invalid.wav", range, stems: [{ stem: "piano", path: "invalid.wav" }] },
  ]);
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      getItem: () => stored,
      setItem: (_: string, value: string) => { stored = value; },
    },
  });

  const first = useRecentFiles();
  const second = useRecentFiles();
  assert.deepEqual(first.recentFiles.value.map((file) => file.path), [source]);
  first.addRecentFile(source, "song.wav", {
    outputPath: folder, range, stems: [{ stem: "drums", path: `${folder}/first_drums.wav` }],
  });
  first.addRecentFile(source, "song.wav", {
    outputPath: folder,
    range: { startMs: 3_000, endMs: 4_000 },
    stems: [{ stem: "drums", path: `${folder}/second_drums.wav` }],
  });
  assert.equal(second.recentFiles.value.length, 3);
  second.removeRecentFile(second.recentFiles.value[1]);
  assert.deepEqual(JSON.parse(stored).map((file: { range?: { startMs: number } }) => file.range?.startMs), [3_000, undefined]);
});
