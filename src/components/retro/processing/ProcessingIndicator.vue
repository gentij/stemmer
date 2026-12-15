<template>
  <div
    class="processing-bay"
    :data-animations="animationsEnabled ? 'on' : 'off'"
  >
    <div class="processing-head">
      <div class="processing-reel" aria-hidden="true">
        <CassetteReel class="processing-wheel" :theme="theme" :is-playing="animationsEnabled" />
      </div>
      <div class="processing-copy" role="status">
        <h3>{{ deckProgress.label }}</h3>
        <p>{{ deckProgress.detail }}</p>
      </div>
      <span class="processing-led" aria-hidden="true" />
    </div>

    <div class="progress-readout">
      <div class="progress-label">
        <span>{{ progressLabel }}</span>
        <span v-if="progressKnown">{{ progressValue }}%</span>
        <span v-else>WORKING</span>
      </div>
      <div
        class="progress-track"
        role="progressbar"
        :aria-label="progressLabel"
        :aria-valuemin="progressKnown ? 0 : undefined"
        :aria-valuemax="progressKnown ? 100 : undefined"
        :aria-valuenow="progressKnown ? progressValue : undefined"
        :aria-valuetext="progressKnown ? `${progressValue}%` : 'Progress unavailable'"
      >
        <div
          class="progress-fill"
          :class="{ indeterminate: !progressKnown }"
          :style="progressKnown ? { width: `${progressValue}%` } : undefined"
        />
      </div>
    </div>

    <div class="stage-row" role="group" aria-label="Processing stages">
      <div
        v-for="step in deckProgress.phases"
        :key="step.id"
        class="stage"
        :class="`stage-${step.state}`"
        :aria-current="step.state === 'active' ? 'step' : undefined"
      >
        <span class="stage-lamp" aria-hidden="true" />
        <span>{{ step.label }}</span>
        <small>{{ step.state }}</small>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { storeToRefs } from "pinia";
import type { CassetteTheme } from "@/types/retro/cassete.interface";
import type { ProcessingStatus } from "@/stores/splitter-tool.store";
import CassetteReel from "@/components/retro/cassette/CassetteReel.vue";
import { useSettingsStore } from "@/stores/settings.store";
import { mapDeckProgress } from "@/lib/deck-progress";

interface Props {
  theme: CassetteTheme;
  status: ProcessingStatus;
  progress?: number;
  currentStage?: string;
  currentStem?: string;
}

const props = withDefaults(defineProps<Props>(), {
  currentStage: "",
  currentStem: "",
});

const { animationsEnabled } = storeToRefs(useSettingsStore());

const deckProgress = computed(() =>
  mapDeckProgress(props.status, props.currentStage, props.progress, props.currentStem),
);

const progressValue = computed(() => deckProgress.value.percent);
const progressKnown = computed(() => deckProgress.value.percent !== undefined);

const progressLabel = computed(() => deckProgress.value.percent === undefined
  ? deckProgress.value.label
  : `${deckProgress.value.label} progress`);

</script>

<style scoped>
.processing-bay {
  display: grid;
  gap: 16px;
  min-width: 0;
  padding: clamp(12px, 2.5vw, 32px);
  border: 1px solid var(--deck-edge);
  border-radius: 4px;
  background: var(--deck-well);
  color: var(--deck-ink);
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
}
.processing-head {
  display: flex;
  align-items: center;
  gap: 9px;
  min-width: 0;
  padding-bottom: 14px;
  border-bottom: 1px solid var(--deck-edge);
}
.processing-reel { width: 40px; height: 40px; flex: 0 0 40px; }
.processing-reel > .processing-wheel { width: 100%; height: 100%; }
.processing-copy { min-width: 0; }
.processing-copy h3 {
  margin: 0;
  color: var(--deck-light);
  font-size: .85rem;
  letter-spacing: .13em;
  text-transform: uppercase;
}
.processing-copy p {
  margin: 2px 0 0;
  color: var(--deck-accent);
  font-size: .75rem;
  overflow-wrap: anywhere;
}
.processing-led {
  width: 6px;
  height: 6px;
  margin-left: auto;
  flex: 0 0 6px;
  border: 1px solid var(--deck-accent);
  border-radius: 50%;
  background: var(--deck-accent);
  box-shadow: 0 0 6px color-mix(in srgb, var(--deck-accent) 70%, transparent);
}
.progress-readout { display: grid; gap: 4px; }
.progress-label {
  display: flex;
  justify-content: space-between;
  color: var(--deck-muted);
  font-size: .61rem;
  letter-spacing: .06em;
  text-transform: uppercase;
}
.progress-label span:last-child { color: var(--deck-accent); font-weight: 700; }
.progress-track {
  position: relative;
  height: 7px;
  overflow: hidden;
  border: 1px solid var(--deck-edge);
  background: var(--deck-well);
}
.progress-fill {
  height: 100%;
  background: var(--deck-accent);
  transition: width 300ms ease-out;
}
.progress-fill.indeterminate {
  width: 35%;
  animation: progress-scan 1.4s ease-in-out infinite;
}
.stage-row {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 4px;
}
.stage {
  display: grid;
  justify-items: center;
  gap: 3px;
  color: var(--deck-muted);
  font-size: .57rem;
  text-transform: uppercase;
}
.stage small {
  color: var(--deck-muted);
  font-size: .57rem;
  letter-spacing: .04em;
}
.stage-lamp {
  width: 7px;
  height: 7px;
  border: 1px solid var(--deck-muted);
  border-radius: 50%;
}
.stage-complete { color: var(--deck-light); }
.stage-active { color: var(--deck-accent); }
.stage-active small { color: var(--deck-accent); }
.stage-complete .stage-lamp {
  border-color: var(--deck-light);
  background: var(--deck-light);
}
.stage-active .stage-lamp {
  border-color: var(--deck-accent);
  background: var(--deck-accent);
}
@keyframes progress-scan {
  0% { transform: translateX(-120%); }
  100% { transform: translateX(300%); }
}
@media (prefers-reduced-motion: reduce) {
  .processing-wheel :deep(.reel-rotor) { animation: none; }
  .progress-fill { transition: none; }
  .progress-fill.indeterminate { animation: none; width: 100%; opacity: .55; }
}
.processing-bay[data-animations="off"] .progress-fill {
  animation: none;
  transition: none;
}
.processing-bay[data-animations="off"] .progress-fill.indeterminate { width: 100%; opacity: .35; }
</style>
