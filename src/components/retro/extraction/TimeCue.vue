<template>
  <div class="cue-readout" role="group" :aria-label="`${label} time`">
    <span class="cue-label" aria-hidden="true">{{ label }}</span>
    <div class="cue-segments">
      <template v-for="segment in segments" :key="segment.key">
        <span v-if="segment.separator" aria-hidden="true">{{ segment.separator }}</span>
        <input
          type="text"
          inputmode="numeric"
          autocomplete="off"
          :aria-label="`${label} ${segment.key}`"
          :style="{ width: `${segment.length + 0.75}ch` }"
          :value="formatted[segment.key]"
          @beforeinput="blockText"
          @input="onInput($event, segment)"
          @focus="selectSegment"
          @blur="commitSegment($event, segment)"
          @keydown.enter.prevent="blurSegment"
        />
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick } from "vue";
import { formatEditorTime, sanitizeTimeSegment, type EditorTime } from "@/lib/extraction-range-editor";

const props = defineProps<{ label: string; time: number; durationMs: number }>();
const emit = defineEmits<{ (e: "update", time: number): void }>();

interface Segment {
  key: keyof EditorTime;
  length: number;
  maximum: number;
  factor: number;
  separator?: string;
}

const formatted = computed(() => formatEditorTime(props.time));
const segments = computed<Segment[]>(() => {
  const hours = Math.floor(props.durationMs / 3_600_000);
  return [
    ...(hours > 0 ? [{ key: "hours" as const, length: Math.max(2, String(hours).length), maximum: hours, factor: 3_600_000 }] : []),
    { key: "minutes", length: 2, maximum: 59, factor: 60_000, separator: hours > 0 ? ":" : undefined },
    { key: "seconds", length: 2, maximum: 59, factor: 1_000, separator: ":" },
    { key: "milliseconds", length: 3, maximum: 999, factor: 1, separator: "." },
  ];
});

function blockText(event: Event) {
  const { inputType, data } = event as InputEvent;
  if (inputType === "insertText" && data && /\D/.test(data)) {
    event.preventDefault();
  }
}

function selectSegment(event: FocusEvent) {
  (event.currentTarget as HTMLInputElement).select();
}

function blurSegment(event: KeyboardEvent) {
  (event.currentTarget as HTMLInputElement).blur();
}

function onInput(event: Event, { key, length, maximum }: Segment) {
  const input = event.currentTarget as HTMLInputElement;
  if (input.value === "") return; // Allow deletion while editing; restore on blur if left empty.
  const cleaned = sanitizeTimeSegment(input.value, length, formatted.value[key], maximum);
  if (input.value !== cleaned) input.value = cleaned;
}

async function commitSegment(event: FocusEvent, { key, length, maximum, factor }: Segment) {
  const input = event.currentTarget as HTMLInputElement;
  const previous = formatted.value[key];
  const next = sanitizeTimeSegment(input.value, length, previous, maximum);
  emit("update", props.time + (Number(next) - Number(previous)) * factor);
  await nextTick();
  // Clamping can leave the prop unchanged, so normalize the visible field even then.
  input.value = formatted.value[key];
}
</script>

<style scoped>
.cue-readout {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  min-width: 0;
  padding: 4px 8px;
  border: 1px solid #4d4b51;
  border-radius: 4px;
  background: #111315;
  color: #f0f5df;
  box-shadow: inset 0 2px 5px #000;
  font: 600 .9rem ui-monospace, monospace;
}
.cue-label {
  font-size: .65rem;
  letter-spacing: .1em;
  text-transform: uppercase;
  color: #c4cab7;
}
.cue-segments { display: flex; align-items: center; }
input { min-width: 0; background: #ffffff0a; text-align: center; border-radius: 2px; padding-block: 4px; }
input:focus { outline: 1px solid var(--deck-accent); background: #ffffff1c; }
</style>
