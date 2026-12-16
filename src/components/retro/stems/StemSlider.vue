<template>
  <div class="channel-control">
    <div class="channel-label">
      <label
        :for="`${stem.id}-volume`"
        class="stem-name"
      >
        <span class="channel-number" aria-hidden="true">{{ String(stem.id === 'vocals' ? 1 : stem.id === 'drums' ? 2 : stem.id === 'bass' ? 3 : 4).padStart(2, '0') }}</span>
        {{ stem.name }}
      </label>
      <Motion
        :animate="{ scale: isDragging ? 1.1 : 1 }"
        :transition="{ type: 'spring', stiffness: 400, damping: 25 }"
      >
        <span class="volume-readout">{{ displayVolume.toFixed(0) }}%</span>
      </Motion>
    </div>
    <input
      :id="`${stem.id}-volume`"
      :value="displayVolume"
      type="range"
      min="0"
      max="100"
      class="stem-slider"
      :style="{
        '--slider-color': color,
        '--slider-progress': `${displayVolume}%`,
      }"
      @input="onInput"
      @mousedown="startDrag"
      @mouseup="onDragEnd"
      @touchstart="startDrag"
      @touchend="onDragEnd"
      @touchcancel="onDragEnd"
      @pointercancel="onDragEnd"
      @change="onDragEnd"
      @blur="onDragEnd"
    />
  </div>
</template>

<script setup lang="ts">
import { watch } from "vue";
import { Motion } from "motion-v";
import type { Stem } from "@/types/stems.interface";
import { useVolumeControl } from "@/composables/useVolumeControl";

const props = defineProps<{ stem: Stem; color: string }>();

const emit = defineEmits<{
  (e: "volume-change", volume: number): void;
  (e: "volume-final", volume: number): void;
}>();

const {
  displayVolume,
  isDragging,
  handleVolumeInput,
  startDrag,
  endDrag,
  syncVolume,
} = useVolumeControl({
  initialVolume: props.stem.volume,
  onVolumeChange: (volume) => emit("volume-change", volume),
  onVolumeFinal: (volume) => emit("volume-final", volume),
});

function onInput(event: Event) {
  const target = event.target as HTMLInputElement;
  handleVolumeInput(Number(target.value));
}

function onDragEnd(event: Event) {
  if (!isDragging.value) return;
  const target = event.target as HTMLInputElement;
  endDrag(Number(target.value));
}

watch(() => props.stem.volume, (newVolume) => {
  syncVolume(newVolume);
});
</script>

<style scoped>
.channel-control {
  min-width: 0;
  flex: 1;
}

.channel-label {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 5px;
  margin-bottom: 5px;
}

.stem-name {
  min-width: 0;
  overflow: hidden;
  color: white;
  font-size: 0.68rem;
  font-weight: 700;
  letter-spacing: 0.07em;
  text-overflow: ellipsis;
  text-transform: uppercase;
  white-space: nowrap;
}

.channel-number {
  margin-right: 5px;
  color: v-bind(color);
  font-size: 0.58rem;
}

.volume-readout {
  flex: 0 0 auto;
  color: rgba(255, 255, 255, 0.62);
  font-size: 0.62rem;
}

.stem-slider {
  display: block;
  width: 100%;
  height: 7px;
  appearance: none;
  accent-color: var(--slider-color);
  cursor: pointer;
  background: linear-gradient(
    to right,
    var(--slider-color) 0%,
    var(--slider-color) var(--slider-progress),
     color-mix(in srgb, var(--slider-color) 18%, transparent) var(--slider-progress),
     color-mix(in srgb, var(--slider-color) 18%, transparent) 100%
  );
  transition: background 0.1s ease-out;
}

.stem-slider::-webkit-slider-thumb {
  appearance: none;
  width: 17px;
  height: 17px;
  border-radius: 50%;
  background: white;
  cursor: grab;
  border: 2px solid var(--slider-color);
  box-shadow: none;
  transition: transform 0.15s cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 0.15s ease;
}

.stem-slider::-webkit-slider-thumb:hover {
  transform: scale(1.15);
  box-shadow: 0 3px 8px rgba(0, 0, 0, 0.4);
}

.stem-slider::-webkit-slider-thumb:active {
  cursor: grabbing;
  transform: scale(1.25);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.5);
}
</style>
