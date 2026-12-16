<template>
  <div class="cue-readout" role="group" :aria-label="`${label} time`">
    <span class="cue-label">{{ label }}</span>
    <div class="cue-segments">
      <template v-for="(segment, index) in segments" :key="segment.key">
        <span v-if="segment.separator" aria-hidden="true">{{ segment.separator }}</span>
        <input
          :ref="(element) => setInputRef(element, index)"
          type="text"
          inputmode="numeric"
          autocomplete="off"
          :maxlength="segment.length"
          :aria-label="`${label} ${segment.key}`"
          :style="{ width: `${segment.length + 0.75}ch` }"
          :value="formatted[segment.key]"
          @beforeinput="rememberInput"
          @input="onInput($event, segment)"
          @focus="selectSegment"
          @blur="commitSegment($event, segment)"
          @keydown.enter.prevent="blurSegment"
        />
        <span class="cue-unit" aria-hidden="true">{{ segment.unit }}</span>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, ref } from "vue";
import {
  formatEditorTime,
  sanitizeTimeSegment,
  shouldAdvanceTimeSegment,
  type EditorTime,
} from "@/lib/extraction-range-editor";

const props = defineProps<{ label: string; time: number; durationMs: number; advanceToNextCue?: boolean }>();
const emit = defineEmits<{
  (e: "update", time: number): void;
  (e: "advance"): void;
}>();

interface Segment {
  key: keyof EditorTime;
  length: number;
  maximum: number;
  factor: number;
  unit: string;
  separator?: string;
}

const inputRefs = ref<HTMLInputElement[]>([]);
const inputBeforeInput = new WeakMap<HTMLInputElement, {
  inputType: string | undefined;
  data: string | null;
  selectionStart: number | null;
  selectionEnd: number | null;
  valueLength: number;
}>();

const formatted = computed(() => formatEditorTime(props.time));
const segments = computed<Segment[]>(() => {
  const hours = Math.floor(props.durationMs / 3_600_000);
  return [
    ...(hours > 0 ? [{ key: "hours" as const, length: Math.max(2, String(hours).length), maximum: hours, factor: 3_600_000, unit: "h" }] : []),
    { key: "minutes", length: 2, maximum: 59, factor: 60_000, unit: "m", separator: hours > 0 ? ":" : undefined },
    { key: "seconds", length: 2, maximum: 59, factor: 1_000, unit: "s", separator: ":" },
    { key: "milliseconds", length: 3, maximum: 999, factor: 1, unit: "ms", separator: "." },
  ];
});

function focusFirstSegment() {
  inputRefs.value[0]?.focus();
}

defineExpose({ focusFirstSegment });

function rememberInput(event: Event) {
  const input = event.currentTarget as HTMLInputElement;
  const { inputType, data } = event as InputEvent;
  inputBeforeInput.set(input, {
    inputType,
    data,
    selectionStart: input.selectionStart,
    selectionEnd: input.selectionEnd,
    valueLength: input.value.length,
  });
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

function setInputRef(element: unknown, index: number) {
  if (element instanceof HTMLInputElement) inputRefs.value[index] = element;
}

async function onInput(event: Event, segment: Segment) {
  const input = event.currentTarget as HTMLInputElement;
  const before = inputBeforeInput.get(input);
  inputBeforeInput.delete(input);
  if (input.value === "") return; // Allow deletion while editing; restore on blur if left empty.
  const rawValue = input.value;
  const cleaned = sanitizeTimeSegment(input.value, segment.length, formatted.value[segment.key], segment.maximum);
  if (input.value !== cleaned) input.value = cleaned;
  if (before && shouldAdvanceTimeSegment({
    ...before,
    nextValue: rawValue,
    length: segment.length,
    maximum: segment.maximum,
  })) {
    const index = segments.value.findIndex(({ key }) => key === segment.key);
    const next = inputRefs.value[index + 1];
    if (!next && !props.advanceToNextCue) return;
    input.blur();
    await nextTick();
    if (next) next.focus();
    else emit("advance");
  }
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
  border: 1px solid var(--deck-edge);
  border-radius: 4px;
  background: var(--deck-well);
  color: var(--deck-ink);
  box-shadow: inset 0 2px 5px #0006;
  font: 600 .9rem ui-monospace, monospace;
}
.cue-label {
  font-size: .65rem;
  letter-spacing: .1em;
  text-transform: uppercase;
  color: var(--deck-muted);
}
.cue-segments { display: flex; align-items: center; }
input { min-width: 0; background: color-mix(in srgb, var(--deck-light) 8%, transparent); text-align: center; border-radius: 2px; padding-block: 4px; }
input:focus { outline: 1px solid var(--deck-accent); background: color-mix(in srgb, var(--deck-light) 18%, transparent); }
.cue-unit { margin-left: 4px; color: var(--deck-muted); font-size: .6rem; }
</style>
