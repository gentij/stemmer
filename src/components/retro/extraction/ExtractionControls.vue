<template>
  <section
    class="extract-deck w-full p-3 sm:p-4"
    aria-labelledby="extract-title"
  >
    <div class="cue-heading flex items-center justify-between gap-3 border-b pb-2">
      <p id="extract-title" class="text-[10px] font-mono uppercase tracking-[0.22em] opacity-70">Stem extraction / cue bay</p>
      <button type="button" class="shrink-0 rounded border px-2 py-1 text-[10px] font-mono uppercase tracking-wider opacity-80 hover:opacity-100" :disabled="disabled" aria-label="Eject track" @click="$emit('clear')">
        Eject
      </button>
    </div>

    <div class="cue-routing mt-3 grid gap-3">
      <fieldset :disabled="disabled" class="min-w-0">
        <legend class="mb-2 text-[10px] font-mono uppercase tracking-[0.18em] opacity-70">Tape in / out</legend>
        <div class="grid grid-cols-2 gap-2">
          <label
            v-for="choice in rangeChoices"
            :key="choice.label"
            class="flex min-h-10 cursor-pointer items-center gap-2 rounded border px-2 py-2 text-xs font-mono uppercase transition"
            :class="wholeTrack === choice.value ? 'range-key-active' : 'range-key'"
          >
            <input v-model="wholeTrack" class="sr-only" type="radio" :value="choice.value" @change="choice.value || $emit('inspect')" />
            <span class="range-lamp h-2 w-2 rounded-full border" aria-hidden="true" />
            {{ choice.label }}
          </label>
        </div>

        <div v-if="!wholeTrack && durationMs > 0" class="mt-3 grid gap-1.5">
          <TimeCue label="Start" :time="section.startMs" :duration-ms="durationMs" advance-to-next-cue @update="updateTime('start', $event)" @advance="endCue?.focusFirstSegment()" />
          <TimeCue ref="endCue" label="End" :time="section.endMs" :duration-ms="durationMs" @update="updateTime('end', $event)" />
          <p class="cue-hint">Enter all digits to advance, or press Tab.</p>
        </div>
        <div v-if="!wholeTrack && inspecting" class="inspection-readout mt-2" role="status">
          <span class="inspection-lamp" :class="{ 'is-active': settings.animationsEnabled }" aria-hidden="true" />
          <span>
            <strong>Inspecting track</strong>
            <small>Reading duration before cue editing</small>
          </span>
        </div>
        <div v-else-if="!wholeTrack && inspectionError" class="inspection-error mt-2" role="alert">
          <strong>Track inspection unavailable</strong>
          <span>{{ inspectionError }}</span>
          <button type="button" class="retry-button" @click="$emit('inspect')">Retry duration</button>
        </div>
        <p v-else-if="rangeError" class="mt-2 text-xs text-red-200" role="alert">{{ rangeError }}</p>
        <p v-if="!wholeTrack && durationMs" class="mt-2 text-[10px] font-mono opacity-65">TRACK LENGTH {{ formatClockInput(durationMs) }}</p>
      </fieldset>

      <fieldset :disabled="disabled" class="min-w-0">
        <legend class="mb-2 text-[10px] font-mono uppercase tracking-[0.18em] opacity-70">Routing keys</legend>
        <div class="grid grid-cols-2 gap-1.5">
          <label v-for="stem in STEM_IDS" :key="stem" class="stem-key flex cursor-pointer items-center gap-1.5 rounded border px-2 py-2 text-[11px] font-mono uppercase">
            <input v-model="selected" type="checkbox" :value="stem" class="accent-current" />
            {{ stem }}
          </label>
        </div>
      </fieldset>
    </div>

    <p v-if="!hasOutputDirectory" class="mt-3 text-xs text-amber-200">Choose an output folder in Settings before extracting.</p>
    <p v-if="errorMessage" class="mt-3 text-xs text-red-200 [overflow-wrap:anywhere]" role="alert">{{ errorMessage }}</p>
    <button
      type="button"
      class="extract-button mt-3 w-full rounded border-2 px-4 py-3 font-mono text-sm font-bold uppercase tracking-[0.18em] disabled:cursor-not-allowed disabled:opacity-40"
      :disabled="!canExtract"
      @click="submit"
    >
      Extract selected stems
    </button>
  </section>
</template>

<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { STEM_IDS, type ExtractionRange, type StemId } from "@/types/extraction";
import { formatClockInput, validateExtractionRange } from "@/lib/extraction-validation";
import { clampExtractionRange } from "@/lib/extraction-range-editor";
import { useSettingsStore } from "@/stores/settings.store";
import TimeCue from "./TimeCue.vue";

const props = defineProps<{
  durationMs: number;
  inspecting: boolean;
  inspectionError: string;
  errorMessage: string;
  hasOutputDirectory: boolean;
  disabled: boolean;
}>();
const emit = defineEmits<{
  (e: "extract", range: ExtractionRange | null, stems: StemId[]): void;
  (e: "inspect"): void;
  (e: "clear"): void;
}>();

const rangeChoices = [
  { label: "Whole track", value: true },
  { label: "Custom section", value: false },
] as const;
const wholeTrack = ref(true);
const section = ref<ExtractionRange>({ startMs: 0, endMs: 0 });
const selected = ref<StemId[]>([...STEM_IDS]);
const endCue = ref<InstanceType<typeof TimeCue> | null>(null);
const settings = useSettingsStore();

const range = computed(() => wholeTrack.value ? null : { ...section.value });
const rangeError = computed(() => validateExtractionRange(range.value, props.durationMs));
const canExtract = computed(() =>
  !props.disabled && props.hasOutputDirectory && selected.value.length > 0 &&
  (wholeTrack.value || (!props.inspecting && !props.inspectionError && !rangeError.value)),
);
watch(() => props.durationMs, (duration) => {
  section.value = { startMs: 0, endMs: duration };
}, { immediate: true });

function updateTime(endpoint: "start" | "end", time: number) {
  if (props.durationMs > 0) {
    section.value = clampExtractionRange(section.value, endpoint, time, props.durationMs);
  }
}

function submit(event: MouseEvent) {
  const panel = (event.currentTarget as HTMLElement).closest(".extract-deck");
  const active = document.activeElement;
  if (active instanceof HTMLInputElement && active.inputMode === "numeric" && panel?.contains(active)) {
    active.blur(); // Commit the focused cue before reading the range.
  }
  if (canExtract.value) emit("extract", range.value, [...selected.value]);
}

</script>

<style scoped>
.extract-deck { container-type: inline-size; color: var(--deck-ink); background: var(--deck-panel); }
.cue-heading { border-color: var(--deck-edge); }
.cue-hint { color: var(--deck-muted); font: 500 .67rem ui-monospace, monospace; }
.inspection-readout, .inspection-error {
  display: flex;
  align-items: flex-start;
  gap: .55rem;
  padding: .55rem .65rem;
  border: 1px solid var(--deck-edge);
  background: var(--deck-well);
  color: var(--deck-muted);
  font: 500 .67rem/1.35 ui-monospace, monospace;
}
.inspection-readout strong, .inspection-error strong {
  display: block;
  color: var(--deck-ink);
  font-size: .63rem;
  letter-spacing: .08em;
  text-transform: uppercase;
}
.inspection-readout small {
  display: block;
  margin-top: .15rem;
  font-size: .63rem;
}
.inspection-lamp {
  width: .45rem;
  height: .45rem;
  margin-top: .2rem;
  flex: 0 0 .45rem;
  border: 1px solid var(--deck-accent);
  border-radius: 50%;
  background: var(--deck-accent);
  box-shadow: 0 0 6px color-mix(in srgb, var(--deck-accent) 70%, transparent);
}
.inspection-lamp.is-active { animation: inspection-pulse 1.2s ease-in-out infinite; }
.inspection-error {
  display: grid;
  color: #fecaca;
  border-color: color-mix(in srgb, #fca5a5 55%, var(--deck-edge));
}
.inspection-error span { overflow-wrap: anywhere; }
.retry-button {
  justify-self: start;
  padding: .3rem .5rem;
  border: 1px solid #fca5a5;
  color: #fee2e2;
  font: inherit;
  text-transform: uppercase;
}
.retry-button:hover { background: color-mix(in srgb, #fca5a5 15%, transparent); }
@container (min-width: 500px) {
  .cue-routing { grid-template-columns: minmax(0, 3fr) minmax(0, 2fr); }
}
.range-key, .stem-key { border-color: color-mix(in srgb, var(--deck-edge, var(--deck-light)) 70%, transparent); background: var(--deck-well, var(--deck-panel)); }
.range-key-active { border-color: var(--deck-accent); background: color-mix(in srgb, var(--deck-accent) 20%, var(--deck-panel)); box-shadow: inset 0 0 0 1px var(--deck-accent); }
.range-lamp { border-color: var(--deck-light); }
.range-key-active .range-lamp { border-color: var(--deck-accent); background: var(--deck-accent); box-shadow: 0 0 7px var(--deck-accent); }
.range-key:focus-within, .range-key-active:focus-within { outline: 2px solid var(--deck-accent); outline-offset: 2px; }
.stem-key:has(input:checked) { border-color: var(--deck-accent); color: var(--deck-accent); }
.extract-button {
  cursor: pointer;
  border-color: var(--deck-edge);
  background: linear-gradient(color-mix(in srgb, var(--deck-key) 75%, var(--deck-accent)), var(--deck-key));
  color: var(--deck-ink);
}
.extract-button:hover:not(:disabled) { border-color: var(--deck-accent); }
@keyframes inspection-pulse {
  50% { opacity: .35; transform: scale(.75); }
}
@media (prefers-reduced-motion: reduce) {
  .inspection-lamp.is-active { animation: none; }
}
</style>
