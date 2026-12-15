<template>
  <section
    class="stem-mixer"
    :style="{
      '--mixer-accent': theme.borderColor,
      '--mixer-light': theme.tapeColor,
      '--mixer-panel': theme.controlBg,
      '--mixer-ink': theme.textDark,
    }"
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
        @click="handleMuteAll"
        class="deck-button"
        :style="{
          borderColor: `${theme.borderColor}`,
          backgroundColor: allMuted ? `${theme.borderColor}60` : 'rgba(0, 0, 0, 0.85)',
          '--button-color': theme.borderColor,
        }"
      >
        <VolumeX
          v-if="allMuted"
          :size="15"
          :style="{ color: theme.borderColor }"
        />
        <Volume2
          v-else
          :size="18"
          :style="{ color: theme.borderColor }"
        />
        <span
          class="button-label"
          :style="{ color: theme.borderColor, textShadow: `0 1px 2px rgba(0, 0, 0, 0.8)` }"
        >
          {{ allMuted ? 'Unmute All' : 'Mute All' }}
        </span>
      </button>

      <button
        @click="handleToggleLock"
        class="deck-button"
        :style="{
          borderColor: volumesLocked ? theme.tapeAccent : theme.borderColor,
          backgroundColor: volumesLocked ? `${theme.tapeAccent}70` : 'rgba(0, 0, 0, 0.85)',
          '--button-color': volumesLocked ? theme.tapeAccent : theme.borderColor,
        }"
      >
        <Lock
          v-if="volumesLocked"
          :size="15"
          :style="{ 
            color: theme.tapeAccent,
            filter: 'drop-shadow(0 1px 2px rgba(0, 0, 0, 0.8))'
          }"
        />
        <Unlock
          v-else
          :size="18"
          :style="{ 
            color: theme.borderColor,
            filter: 'drop-shadow(0 1px 2px rgba(0, 0, 0, 0.8))'
          }"
        />
        <span
          class="button-label"
          :style="{ 
            color: volumesLocked ? theme.tapeAccent : theme.borderColor,
            textShadow: `0 1px 2px rgba(0, 0, 0, 0.8)`
          }"
        >
          {{ volumesLocked ? 'Locked' : 'Lock Volumes' }}
        </span>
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
  color: var(--mixer-light);
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  background:
    linear-gradient(135deg, rgba(255, 255, 255, 0.07), transparent 34%),
    var(--mixer-panel);
  border: 2px solid var(--mixer-accent);
  border-radius: 7px;
  box-shadow: inset 0 0 0 2px rgba(0, 0, 0, 0.45), 0 8px 20px rgba(0, 0, 0, 0.32);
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
  border-bottom: 1px solid color-mix(in srgb, var(--mixer-light) 28%, transparent);
}

.mixer-heading {
  display: flex;
  align-items: baseline;
  gap: 9px;
  min-width: 0;
}

.brand-mark {
  color: var(--mixer-accent);
  font-size: 0.62rem;
  font-weight: 900;
  letter-spacing: 0.14em;
}

.mixer-title {
  overflow: hidden;
  color: var(--mixer-light);
  font-size: 0.67rem;
  font-weight: 700;
  letter-spacing: 0.11em;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.mixer-status {
  flex: 0 0 auto;
  color: color-mix(in srgb, var(--mixer-light) 70%, transparent);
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
  background: var(--mixer-accent);
  box-shadow: 0 0 7px var(--mixer-accent);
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
  color: var(--button-color);
  border: 1px solid var(--button-color);
  border-radius: 3px;
  box-shadow: inset 0 1px rgba(255, 255, 255, 0.14), 0 2px 0 rgba(0, 0, 0, 0.65);
  cursor: pointer;
  font-family: inherit;
  transition: transform 120ms ease, filter 120ms ease;
}

.deck-button:hover,
.deck-button:focus-visible {
  filter: brightness(1.2);
  transform: translateY(-1px);
}

.deck-button:active {
  box-shadow: inset 0 2px 3px rgba(0, 0, 0, 0.55);
  transform: translateY(1px);
}

.button-label {
  color: var(--button-color);
  font-size: 0.59rem;
  font-weight: 800;
  letter-spacing: 0.08em;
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
