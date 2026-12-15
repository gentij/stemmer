<template>
  <div class="export-keys" role="group" aria-label="Export actions">
    <button type="button" class="folder-key" :disabled="disabled || !outputPath" @click="handleOpenFolder">Open Folder</button>
    <button type="button" :disabled="disabled || !canReextract" @click="$emit('reextract')">Extract again</button>
    <button type="button" :disabled="disabled || !canReset" @click="handleReset">New Track</button>
  </div>
</template>

<script setup lang="ts">
import { openPath } from "@tauri-apps/plugin-opener";
import { useSplitterToolStore } from "@/stores/splitter-tool.store";
import { useAudioCoreStore } from "@/stores/audio-core.store";
import { useStemsAudioStore } from "@/stores/stems-audio.store";
import { useToast } from "@/composables/useToast";

const props = defineProps<{ outputPath?: string; canReextract?: boolean; canReset?: boolean; disabled?: boolean }>();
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
.export-keys { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; }
button {
  min-height: 34px;
  padding: 5px 4px;
  border: 1px solid var(--deck-edge);
  border-radius: 4px;
  background: linear-gradient(var(--deck-key), var(--deck-panel));
  box-shadow: 0 2px #111117, inset 0 1px #ffffff12;
  color: var(--deck-ink);
  font: 600 .72rem ui-monospace, monospace;
  cursor: pointer;
}
.folder-key { color: var(--deck-accent); }
button:hover:not(:disabled) { border-color: var(--deck-accent); }
button:active:not(:disabled) { transform: translateY(1px); }
button:disabled { opacity: .45; cursor: not-allowed; }
</style>
