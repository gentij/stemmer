<template>
  <div class="w-full">
    <button
      type="button"
      :disabled="disabled"
      class="load-key"
      :class="{ 'drag-active': isDragging && !disabled }"
      @click="openFileDialog"
    >
      <svg
        class="size-4 shrink-0"
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M9 16V10H5L12 3L19 10H15V16H9ZM5 20V18H19V20H5Z"
          fill="currentColor"
        />
      </svg>
      <span>{{ isDragging && !disabled ? "Drop to load audio" : "Load audio file" }}</span>
    </button>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount } from "vue";
import { open as openDialog } from "@tauri-apps/plugin-dialog";
import { listen, TauriEvent } from "@tauri-apps/api/event";
import { useToast } from "@/composables/useToast";

interface Props {
  disabled?: boolean;
}

const props = defineProps<Props>();

const emit = defineEmits<{
  (e: "fileSelected", path: string): void;
}>();
const isDragging = ref(false);
const toast = useToast();
const unlisteners: (() => void)[] = [];
let disposed = false;

const AUDIO_EXT = /\.(mp3|wav|m4a|flac|ogg|aac)$/i;

function handlePickedPath(path: string) {
  if (disposed || props.disabled || !AUDIO_EXT.test(path)) return;

  emit("fileSelected", path);
}

async function openFileDialog() {
  try {
    const picked = await openDialog({
      title: "Select an audio file",
      multiple: false,
      filters: [{ name: "Audio", extensions: ["mp3", "wav", "m4a", "flac", "ogg", "aac"] }],
    });
    if (typeof picked === "string") handlePickedPath(picked);
  } catch {
    if (!disposed) toast.error("Could not open the file picker.");
  }
}

function trackListener(registration: Promise<() => void>) {
  void registration.then((unlisten) => {
    if (disposed) unlisten();
    else unlisteners.push(unlisten);
  }).catch((error) => console.error("Could not listen for dropped audio files:", error));
}

onMounted(() => {
  trackListener(listen(TauriEvent.DRAG_ENTER, () => {
    isDragging.value = true;
  }));
  trackListener(listen(TauriEvent.DRAG_LEAVE, () => {
    isDragging.value = false;
  }));
  trackListener(listen<{ paths: string[] } | string[]>(TauriEvent.DRAG_DROP, ({ payload }) => {
    isDragging.value = false;
    const paths = Array.isArray(payload) ? payload : payload.paths;
    if (typeof paths?.[0] === "string") handlePickedPath(paths[0]);
  }));
});

onBeforeUnmount(() => {
  disposed = true;
  unlisteners.forEach((unlisten) => unlisten());
});
</script>

<style scoped>
.load-key {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  width: 100%;
  min-height: 36px;
  padding: 5px;
  border: 1px solid var(--deck-edge);
  border-radius: 4px;
  background: linear-gradient(var(--deck-key), var(--deck-panel));
  box-shadow: inset 0 1px #ffffff15, 0 2px #0008;
  color: var(--deck-accent);
  font: 700 .76rem ui-monospace, monospace;
  cursor: pointer;
}
.load-key:hover:not(:disabled), .drag-active { border-color: var(--deck-accent); }
.load-key:disabled { opacity: .45; cursor: not-allowed; }
</style>
