<template>
  <div class="tape-deck">
    <div class="tape-well">
      <div class="tape-carrier">
        <CassetteBody
          v-if="loaded"
          :theme="props.theme"
          :is-playing="isPlaying"
          :gradient-id="uniqueId"
          :track-name="props.trackName"
          :is-skipping="isSkipping"
        />
        <div v-else class="empty-tape" aria-hidden="true">
          <div class="empty-reels"><i></i><i></i></div>
          <span>NO CASSETTE</span>
        </div>
      </div>
    </div>
    <CassetteControls
      :is-playing="isPlaying"
      :disabled="transportDisabled"
      @toggle="togglePlay"
      @back="skipBackward"
      @forward="skipForward"
    />
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from "vue";
import { storeToRefs } from "pinia";
import type { CassetteTheme } from "@/types/retro/cassete.interface";
import { transportShortcut } from "@/lib/transport-shortcuts";
import { defaultCassetteTheme } from "@/constants/retro/cassete";
import { useStemsAudioStore } from "@/stores/stems-audio.store";
import { useSplitterToolStore } from "@/stores/splitter-tool.store";
import { useSettingsStore } from "@/stores/settings.store";
import CassetteBody from "./CassetteBody.vue";
import CassetteControls from "./CassetteControls.vue";
import tapeInsertSound from "@/assets/sounds/tape-recorder-start.wav";

interface Props {
  theme?: CassetteTheme;
  trackName?: string;
  loaded: boolean;
  transportDisabled?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  theme: () => defaultCassetteTheme,
  trackName: "",
});

const stemsAudioStore = useStemsAudioStore();
const splitterStore = useSplitterToolStore();
const settingsStore = useSettingsStore();
const { isPlaying } = storeToRefs(stemsAudioStore);
const { status } = storeToRefs(splitterStore);
const { soundEnabled } = storeToRefs(settingsStore);

const uniqueId = Math.random().toString(36).slice(2);
const isSkipping = ref(false);

function playTapeInsertSound() {
  if (!soundEnabled.value) return;
  const audio = new Audio(tapeInsertSound);
  audio.volume = 0.3;
  audio.play().catch(() => {});
}

watch(() => props.loaded ? props.trackName : "", (track) => {
  if (track) playTapeInsertSound();
}, { immediate: true });

watch(() => status.value, (newStatus, oldStatus) => {
  if (newStatus === "finished" && oldStatus !== "finished") {
    playTapeInsertSound();
  }
});

function togglePlay() {
  stemsAudioStore.togglePlayPause();
}

function skipForward() {
  isSkipping.value = true;
  stemsAudioStore.skipForward(10);
  setTimeout(() => {
    isSkipping.value = false;
  }, 500);
}

function skipBackward() {
  isSkipping.value = true;
  stemsAudioStore.skipBackward(10);
  setTimeout(() => {
    isSkipping.value = false;
  }, 500);
}

const interactiveTarget = [
  "button", "input", "textarea", "select", "a[href]", "summary", "[tabindex]",
  "[contenteditable]:not([contenteditable='false'])",
  "[role='button']", "[role='slider']", "[role='textbox']", "[role='combobox']",
].join(",");

function handleTransportKey(event: KeyboardEvent) {
  if (!props.loaded || props.transportDisabled || !stemsAudioStore.allStemsLoaded) return;
  const action = transportShortcut(event);
  if (!action || event.composedPath().some(
    (target) => target instanceof Element && target.matches(interactiveTarget),
  )) return;

  event.preventDefault();
  if (action === "toggle") togglePlay();
  else if (action === "back") skipBackward();
  else skipForward();
}

onMounted(() => window.addEventListener("keydown", handleTransportKey));
onBeforeUnmount(() => window.removeEventListener("keydown", handleTransportKey));
</script>

<style scoped>
.tape-deck {
  display: grid;
  grid-template-rows: minmax(0, 1fr) auto;
  gap: 8px;
  min-height: 0;
  min-width: 0;
}
.tape-well {
  container-type: size;
  display: grid;
  place-items: center;
  min-height: 0;
  padding: clamp(8px, 1.5vw, 20px);
  border: 1px solid var(--deck-edge);
  border-radius: 5px;
  background:
    repeating-linear-gradient(0deg, transparent 0 4px, #ffffff05 4px 5px),
    var(--deck-well);
  box-shadow: inset 0 6px 16px #000a, 0 1px #ffffff12;
}
.tape-carrier { width: min(100%, 560px, calc(100cqh * 1.7)); }
.empty-tape {
  display: grid;
  align-content: center;
  justify-items: center;
  gap: 12%;
  aspect-ratio: 17/10;
  border: 1px dashed var(--deck-edge);
  border-radius: 10px;
  color: var(--deck-muted);
  font: 600 .65rem/1.4 ui-monospace, monospace;
  letter-spacing: .13em;
}
.empty-reels {
  width: 54%;
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: linear-gradient(var(--deck-edge), var(--deck-edge)) center/100% 1px no-repeat;
}
.empty-reels i {
  width: 24%;
  aspect-ratio: 1;
  border-radius: 50%;
  border: 1px solid var(--deck-edge);
  background: radial-gradient(circle, var(--deck-edge) 0 8%, var(--deck-well) 9% 34%, var(--deck-edge) 35% 38%, var(--deck-well) 39%);
}
</style>
