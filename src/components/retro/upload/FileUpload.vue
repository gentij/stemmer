<template>
  <div class="w-full">
    <button
      type="button"
      :disabled="disabled"
      class="w-full flex items-center justify-center gap-2 border rounded-md bg-white/5 hover:bg-white/10 p-2.5 text-left transition-colors cursor-pointer disabled:opacity-50"
      :class="{
        'border-opacity-100 bg-black/20': isDragging,
        'hover:border-opacity-60': !isDragging,
      }"
      :style="{
        borderColor: theme.controlBorder + (isDragging ? '' : '40'),
      }"
      @click="openFileDialog"
    >
      <svg
        class="w-6 h-6 shrink-0 transition-opacity"
        :class="isDragging ? 'opacity-100' : 'opacity-50'"
        :style="{ color: theme.controlBorder }"
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M9 16V10H5L12 3L19 10H15V16H9ZM5 20V18H19V20H5Z"
          :fill="theme.controlBorder"
        />
      </svg>
      <span>
        <span class="block text-white text-sm font-medium">
          {{ isDragging ? "Drop to load audio" : replacement ? "Change audio file" : "Load audio file" }}
        </span>
        <span v-if="!replacement && !isDragging" class="block text-white/70 text-xs">
          or drop an audio file here
        </span>
      </span>
    </button>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount } from "vue";
import { open as openDialog } from "@tauri-apps/plugin-dialog";
import { listen, TauriEvent } from "@tauri-apps/api/event";
import type { CassetteTheme } from "@/types/retro/cassete.interface";
import { useToast } from "@/composables/useToast";

interface Props {
  theme: CassetteTheme;
  disabled?: boolean;
  replacement?: boolean;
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
