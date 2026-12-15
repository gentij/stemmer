<template>
  <div class="export-keys" role="group" aria-label="Export actions">
    <button type="button" class="folder-key" :disabled="!outputPath" @click="handleOpenFolder">Open Folder</button>
    <button v-if="canReextract" type="button" @click="$emit('reextract')">Extract again</button>
    <button type="button" @click="handleReset">New Track</button>
  </div>
</template>

<script setup lang="ts">
import { openPath } from "@tauri-apps/plugin-opener";
import { useSplitterToolStore } from "@/stores/splitter-tool.store";
import { useAudioCoreStore } from "@/stores/audio-core.store";
import { useStemsAudioStore } from "@/stores/stems-audio.store";
import { useToast } from "@/composables/useToast";

const props = defineProps<{ outputPath?: string; canReextract?: boolean }>();
defineEmits<{ (e: "reextract"): void }>();

const splitterStore = useSplitterToolStore();
const audioStore = useAudioCoreStore();
const stemsAudioStore = useStemsAudioStore();
const toast = useToast();

async function handleOpenFolder() {
  if (!props.outputPath) return;
  try {
    await openPath(props.outputPath);
  } catch {
    toast.error("Failed to open output folder. Please navigate manually.");
  }
}

function handleReset() {
  splitterStore.resetProgress();
  audioStore.reset();
  stemsAudioStore.reset();
}
</script>

<style scoped>
.export-keys { display: flex; flex-wrap: wrap; gap: 6px; }
button {
  flex: 1 1 auto;
  min-height: 34px;
  padding: 5px 9px;
  border: 1px solid #66636e;
  border-radius: 4px;
  background: linear-gradient(#393943, #29292e);
  box-shadow: 0 2px #111117, inset 0 1px #ffffff12;
  color: #f4efe9;
  font: 600 .72rem ui-monospace, monospace;
  cursor: pointer;
}
.folder-key { color: var(--deck-accent); }
button:hover:not(:disabled) { border-color: var(--deck-accent); }
button:active:not(:disabled) { transform: translateY(1px); }
button:disabled { opacity: .45; cursor: not-allowed; }
</style>
