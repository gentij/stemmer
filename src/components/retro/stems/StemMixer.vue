<template>
  <section
    class="stem-mixer"
    aria-labelledby="stem-mixer-heading"
  >
    <div class="mixer-faceplate">
      <div class="mixer-heading">
        <span class="brand-mark">ST–04</span>
        <span id="stem-mixer-heading" class="mixer-title">TRACK MIXER</span>
      </div>
      <div class="mixer-status" aria-live="polite">
        <span class="status-led" :class="{ active: stems.length > 0 }" aria-hidden="true" />
        {{ stems.length }} {{ stems.length === 1 ? 'CHANNEL' : 'CHANNELS' }} READY
      </div>
    </div>

    <div class="mixer-controls">
      <button
        type="button"
        @click="handleMuteAll"
        class="deck-button"
        :class="{ active: allMuted }"
      >
        <VolumeX v-if="allMuted" :size="16" aria-hidden="true" />
        <Volume2 v-else :size="16" aria-hidden="true" />
        {{ allMuted ? 'Unmute All' : 'Mute All' }}
      </button>

      <button
        type="button"
        @click="handleToggleLock"
        class="deck-button"
        :class="{ active: volumesLocked }"
        :aria-pressed="volumesLocked"
      >
        <Lock v-if="volumesLocked" :size="16" aria-hidden="true" />
        <Unlock v-else :size="16" aria-hidden="true" />
        Lock Volumes
      </button>
    </div>

    <div class="channel-bank">
      <StemItem
        v-for="(stem, index) in stems"
        :key="stemKeys[index]"
        :stem="stem"
        :theme="props.theme"
        :stem-index="index"
      />
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { storeToRefs } from "pinia";
import { Volume2, VolumeX, Lock, Unlock } from "lucide-vue-next";
import type { CassetteTheme } from "@/types/retro/cassete.interface";
import { defaultCassetteTheme } from "@/constants/retro/cassete";
import { useStemsAudioStore } from "@/stores/stems-audio.store";
import StemItem from "./StemItem.vue";

interface Props {
  theme?: CassetteTheme;
}

const props = withDefaults(defineProps<Props>(), {
  theme: () => defaultCassetteTheme,
});

const stemsAudioStore = useStemsAudioStore();
const { stems: stemsState, volumesLocked } = storeToRefs(stemsAudioStore);

const stems = computed(() => stemsAudioStore.activeStemIds.map((id) => {
  const stem = stemsState.value[id];
  return { ...stem, volume: stem.volume * 100, color: "" };
}));

const stemKeys = computed(() => 
  stems.value.map(stem => `${stem.id}-${stem.audio?.src || 'no-audio'}`)
);

const allMuted = computed(() => {
  return stems.value.length > 0 && stems.value.every((stem) => stem.muted);
});

function handleMuteAll() {
  stemsAudioStore.toggleMuteAll();
}

function handleToggleLock() {
  stemsAudioStore.toggleVolumesLocked();
}
</script>

<style scoped>
.stem-mixer {
  width: 100%;
  min-width: 0;
  padding: 10px;
  color: var(--deck-ink);
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  background: transparent;
}

.mixer-faceplate,
.mixer-controls,
.channel-bank {
  display: flex;
}

.mixer-faceplate {
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-height: 28px;
  padding: 0 3px 8px;
  border-bottom: 1px solid color-mix(in srgb, var(--deck-light) 28%, transparent);
}

.mixer-heading {
  display: flex;
  align-items: baseline;
  gap: 9px;
  min-width: 0;
}

.brand-mark {
  color: var(--deck-accent);
  font-size: 0.62rem;
  font-weight: 900;
  letter-spacing: 0.14em;
}

.mixer-title {
  overflow: hidden;
  color: var(--deck-light);
  font-size: 0.67rem;
  font-weight: 700;
  letter-spacing: 0.11em;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.mixer-status {
  flex: 0 0 auto;
  color: var(--deck-muted);
  font-size: 0.57rem;
  letter-spacing: 0.08em;
  white-space: nowrap;
}

.status-led {
  display: inline-block;
  width: 6px;
  height: 6px;
  margin-right: 4px;
  background: #555;
  border-radius: 50%;
}

.status-led.active {
  background: var(--deck-accent);
  box-shadow: 0 0 7px var(--deck-accent);
}

.mixer-controls {
  justify-content: flex-end;
  gap: 7px;
  padding: 8px 0;
}

.deck-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-height: 27px;
  padding: 4px 9px;
  color: var(--deck-ink);
  border: 1px solid var(--deck-edge);
  border-radius: 3px;
  background: var(--deck-key);
  box-shadow: inset 0 1px rgba(255, 255, 255, 0.14);
  cursor: pointer;
  font: 700 .66rem ui-monospace, monospace;
  transition: transform 120ms ease, filter 120ms ease;
}

.deck-button:hover,
.deck-button:focus-visible {
  border-color: var(--deck-accent);
}

.deck-button:active {
  box-shadow: inset 0 2px 3px rgba(0, 0, 0, 0.55);
  transform: translateY(1px);
}

.deck-button.active {
  color: var(--deck-accent);
  background: color-mix(in srgb, var(--deck-accent) 12%, var(--deck-well));
}

.channel-bank {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 7px;
}

@media (max-width: 560px) {
  .channel-bank {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 380px) {
  .mixer-faceplate {
    align-items: flex-start;
    flex-direction: column;
  }
}
</style>
