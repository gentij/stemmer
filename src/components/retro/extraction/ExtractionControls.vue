<template>
  <section class="w-full max-w-3xl rounded-3xl border-2 p-6 shadow-lg" :style="{ borderColor: theme.borderColor, backgroundColor: theme.housingColor }" aria-labelledby="extract-title">
    <h2 id="extract-title" class="text-white font-mono uppercase tracking-wider">Extract stems</h2>
    <div class="mb-4 flex items-center justify-between gap-3">
      <p class="truncate text-sm text-white/80" :title="trackName">{{ trackName }}</p>
      <button type="button" class="shrink-0 text-sm text-white/70 underline" :disabled="disabled" @click="$emit('clear')">
        Clear track
      </button>
    </div>
    <fieldset class="mb-5" :disabled="disabled">
      <legend class="text-white/80 text-sm font-mono mb-2">Range</legend>
      <p class="text-white/50 text-xs font-mono mb-2">Use MM:SS or HH:MM:SS, with optional .sss milliseconds.</p>
      <label class="flex items-center gap-2 text-white/80 text-sm font-mono">
        <input v-model="wholeTrack" type="radio" :value="true" />
        Whole track
      </label>
      <label class="flex items-center gap-2 text-white/80 text-sm font-mono mt-2">
        <input v-model="wholeTrack" type="radio" :value="false" @change="$emit('inspect')" />
        Custom section
      </label>
      <div v-if="!wholeTrack" class="grid grid-cols-2 gap-3 mt-3">
        <label class="text-white/70 text-xs font-mono">Start
          <input v-model="start" class="block w-full mt-1 rounded border p-2 bg-black/30 text-white" aria-label="Start time" />
        </label>
        <label class="text-white/70 text-xs font-mono">End
          <input v-model="end" class="block w-full mt-1 rounded border p-2 bg-black/30 text-white" aria-label="End time" />
        </label>
      </div>
      <p v-if="!wholeTrack && inspecting" class="text-white/70 text-xs mt-2" role="status">Reading track duration…</p>
      <p v-else-if="!wholeTrack && inspectionError" class="text-red-200 text-xs mt-2" role="alert">{{ inspectionError }}</p>
      <p v-else-if="rangeError" class="text-red-200 text-xs mt-2" role="alert">{{ rangeError }}</p>
      <p v-if="!wholeTrack && durationMs" class="text-white/70 text-xs mt-2">Track length: {{ formatClockInput(durationMs) }}</p>
    </fieldset>
    <fieldset class="mb-5" :disabled="disabled">
      <legend class="text-white/80 text-sm font-mono mb-2">Stems</legend>
      <label v-for="stem in STEM_IDS" :key="stem" class="inline-flex items-center gap-2 mr-4 text-white/80 text-sm font-mono capitalize">
        <input v-model="selected" type="checkbox" :value="stem" />
        {{ stem }}
      </label>
    </fieldset>
    <p v-if="!hasOutputDirectory" class="text-amber-200 text-sm mb-3">Choose an output folder in Settings before extracting.</p>
    <p v-if="errorMessage" class="text-red-200 text-sm mb-3" role="alert">{{ errorMessage }}</p>
    <button type="button" class="w-full rounded-lg border-2 px-4 py-3 text-white font-mono uppercase disabled:opacity-40" :style="{ borderColor: theme.borderColor }" :disabled="!canExtract" @click="submit">
      Extract stems
    </button>
  </section>
</template>

<script setup lang="ts">
import { ref, computed, watch } from "vue";
import type { CassetteTheme } from "@/types/retro/cassete.interface";
import { STEM_IDS, type ExtractionRange, type StemId } from "@/types/extraction";
import { formatClockInput, parseClockInput, validateExtractionRange } from "@/lib/extraction-validation";

const props = defineProps<{
  theme: CassetteTheme;
  trackName: string;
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
const wholeTrack = ref(true);
const start = ref("00:00");
const end = ref("");
const selected = ref<StemId[]>([...STEM_IDS]);
const range = computed<ExtractionRange | null>(() => wholeTrack.value ? null : {
  startMs: parseClockInput(start.value) ?? NaN,
  endMs: parseClockInput(end.value) ?? NaN,
});
const rangeError = computed(() => validateExtractionRange(range.value, props.durationMs));
const canExtract = computed(() =>
  !props.disabled && props.hasOutputDirectory && selected.value.length > 0 &&
  (wholeTrack.value || (!props.inspecting && !props.inspectionError && !rangeError.value)),
);

watch(() => props.durationMs, (duration) => {
  if (duration > 0 && !end.value) end.value = formatClockInput(duration);
}, { immediate: true });

function submit() {
  if (canExtract.value) emit("extract", range.value, [...selected.value]);
}
</script>
