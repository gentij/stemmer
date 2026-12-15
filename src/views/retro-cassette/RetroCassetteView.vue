<template>
  <main
    class="chassis"
    :style="{
      '--deck-accent': currentTheme.tapeAccent,
      '--deck-trim': currentTheme.borderColor,
      '--deck-light': currentTheme.tapeColor,
      '--deck-housing': currentTheme.housingColor,
    }"
  >
    <header class="deck-header">
      <div class="deck-brand">
        <p>ST–04 / CASSETTE WORKSTATION</p>
        <h1>STEMMER</h1>
      </div>
      <div class="deck-grille" aria-hidden="true"></div>
      <ThemeKnob
        :themes="retroCassetteThemes"
        :current-theme-id="currentTheme.id"
        compact
        @change="selectTheme"
      />
      <SettingsButton inline class="deck-settings" />
    </header>

    <div class="deck-grid">
      <section class="deck-module" aria-labelledby="tape-bay-title">
        <h2 id="tape-bay-title" class="module-title"><span>01</span> Tape bay</h2>
        <CassettePlayer
          :key="selectionKey"
          :theme="currentTheme"
          :track-name="currentTrack"
          :loaded="!!audioPath"
          :transport-disabled="!showStems || isLoading || !!playbackError"
        />
        <div class="service-keys">
          <FileUpload
            :disabled="isProcessing || recentOpening"
            @file-selected="handleSelectedPath"
          />
          <ProcessingActions
            :output-path="showStems ? outputPath : undefined"
            :can-reextract="showStems && !!audioPath"
            :can-reset="showStems"
            :disabled="recentOpening"
            @reextract="audioPath && handleSelectedPath(audioPath)"
          />
        </div>
      </section>

      <section class="deck-module signal-panel" aria-labelledby="signal-panel-title">
        <h2 id="signal-panel-title" class="module-title">
          <span>02</span> Signal panel
        </h2>
        <div class="signal-body">
          <ProcessingIndicator
            v-if="isProcessing"
            :theme="currentTheme"
            :status="status"
            :progress="progress"
            :current-stage="currentStage"
            :current-stem="currentStem"
          />
          <template v-else-if="showStems">
            <div class="section-readout">
              <span>WAV EXPORT</span>
              <span v-if="result?.range">
                {{ formatClockInput(result.range.startMs) }} – {{ formatClockInput(result.range.endMs) }}
              </span>
              <span v-else>WHOLE TRACK</span>
            </div>
            <p v-if="isLoading" class="deck-message" role="status">Loading exported stems…</p>
            <p v-else-if="playbackError" class="deck-message text-red-200" role="alert">{{ playbackError }}</p>
            <StemControl v-else :theme="currentTheme" />
          </template>
          <ExtractionControls
            v-if="audioPath"
            v-show="showUpload"
            :key="selectionKey"
            :duration-ms="durationMs"
            :inspecting="inspecting"
            :inspection-error="inspectionError"
            :error-message="errorMessage"
            :has-output-directory="settingsStore.hasValidOutputDirectory"
            :disabled="isProcessing || recentOpening"
            @inspect="inspectSelection"
            @clear="selectTrack(null)"
            @extract="extract"
          />
          <div v-if="!audioPath && showUpload" class="standby">
            <p class="standby-kicker">SOURCE INPUT <span>STANDBY</span></p>
            <p class="standby-title">Load a track</p>
            <p>Use the tape bay to open an audio file, or drop one onto the deck.</p>
            <div class="standby-tracks" aria-label="Available stems">
              <span v-for="(stem, index) in STEM_IDS" :key="stem"><b>0{{ index + 1 }}</b>{{ stem }}</span>
            </div>
          </div>
        </div>
      </section>
    </div>
    <div class="deck-recents">
      <RecentFilesStrip
        :recent-files="recentFiles"
        :disabled="isProcessing || recentOpening"
        @fileSelected="handleRecentFileSelected"
      />
    </div>
    <footer class="deck-footer">
      <span><i aria-hidden="true"></i>{{ deckStatus }}</span>
      <span>STEMMER BY GENTIJ</span>
    </footer>
  </main>
</template>

<script setup lang="ts">
import { computed, ref, onBeforeUnmount } from "vue";
import { storeToRefs } from "pinia";
import CassettePlayer from "@/components/retro/cassette/Cassette.vue";
import StemControl from "@/components/retro/stems/StemMixer.vue";
import ThemeKnob from "@/components/retro/theme-knob/ThemeKnob.vue";
import SettingsButton from "@/components/SettingsButton.vue";
import FileUpload from "@/components/retro/upload/FileUpload.vue";
import ExtractionControls from "@/components/retro/extraction/ExtractionControls.vue";
import ProcessingIndicator from "@/components/retro/processing/ProcessingIndicator.vue";
import ProcessingActions from "@/components/retro/actions/ProcessingActions.vue";
import RecentFilesStrip from "@/components/retro/recent-files/RecentFilesStrip.vue";
import { useRetroCassetteTheme } from "@/composables/useRetroCassetteTheme";
import { useAudioProcessing } from "@/composables/useAudioProcessing";
import { useRecentFiles } from "@/composables/useRecentFiles";
import type { RecentFile } from "@/composables/useRecentFiles";
import { useRecentFileLoader } from "@/composables/useRecentFileLoader";
import { useAudioCoreStore } from "@/stores/audio-core.store";
import { useSettingsStore } from "@/stores/settings.store";
import { formatClockInput } from "@/lib/extraction-validation";
import { STEM_IDS } from "@/types/extraction";

const { currentTheme, retroCassetteThemes, selectTheme } =
  useRetroCassetteTheme();

const {
  currentTrack,
  showStems,
  showUpload,
  isProcessing,
  status,
  progress,
  currentStage,
  currentStem,
  outputPath,
  result,
  errorMessage,
  isLoading,
  playbackError,
  selectTrack,
  inspectSelection,
  extract,
  durationMs,
  inspecting,
  inspectionError,
  selectionKey,
} = useAudioProcessing();

const audioStore = useAudioCoreStore();
const { audioPath } = storeToRefs(audioStore);
const deckStatus = computed(() => {
  if (isProcessing.value) return "Processing";
  if (showStems.value) return "Export complete";
  if (status.value === "error") return "Extraction failed";
  return audioPath.value ? "Tape loaded" : "Standby";
});
const { recentFiles } = useRecentFiles();
const { loadRecentFile } = useRecentFileLoader();
const settingsStore = useSettingsStore();
const recentOpening = ref(false);
let mounted = true;
onBeforeUnmount(() => { mounted = false; });

function handleSelectedPath(path: string) {
  if (isProcessing.value || recentOpening.value) return;
  selectTrack(path);
}

async function handleRecentFileSelected(file: RecentFile) {
  if (isProcessing.value || recentOpening.value) return;
  recentOpening.value = true;
  try {
    await loadRecentFile(file, () => mounted);
  } finally {
    recentOpening.value = false;
  }
}

</script>

<style scoped>
.chassis {
  --deck-base: color-mix(in srgb, #222428 82%, var(--deck-housing));
  --deck-panel: color-mix(in srgb, #1b1d21 89%, var(--deck-housing));
  --deck-well: color-mix(in srgb, #101116 92%, var(--deck-housing));
  --deck-key: color-mix(in srgb, #303137 77%, var(--deck-housing));
  --deck-edge: color-mix(in srgb, #515057 72%, var(--deck-trim));
  --deck-muted: color-mix(in srgb, #b9b8bd 77%, var(--deck-light));
  --deck-ink: color-mix(in srgb, #f5f2ed 90%, var(--deck-light));
  --deck-gutter: clamp(12px, 2vw, 32px);
  height: 100dvh;
  min-width: 0;
  display: grid;
  grid-template-rows: auto minmax(0, 1fr) 60px 32px;
  overflow: hidden;
  background: var(--deck-base);
  color: var(--deck-ink);
}
.deck-header {
  display: grid;
  grid-template-columns: auto 1fr auto auto;
  align-items: center;
  gap: clamp(10px, 2vw, 32px);
  border-top: 3px solid var(--deck-trim);
  border-bottom: 1px solid var(--deck-edge);
  padding: 12px var(--deck-gutter);
  background:
    repeating-linear-gradient(0deg, transparent 0 2px, #ffffff06 2px 3px),
    linear-gradient(115deg, var(--deck-key), var(--deck-base) 64%);
  box-shadow: inset 0 -2px #0005;
}
.deck-brand p, .module-title, .deck-footer, .section-readout, .standby-kicker, .standby-tracks {
  font: 600 .7rem/1.4 ui-monospace, monospace;
  letter-spacing: .1em;
  text-transform: uppercase;
}
.deck-brand p { color: var(--deck-muted); }
.deck-brand h1 {
  font-family: ui-sans-serif, sans-serif;
  font-size: clamp(1.55rem, 3.5vw, 2.8rem);
  font-weight: 800;
  line-height: 1;
  letter-spacing: .045em;
  margin-top: 4px;
}
.deck-grille {
  width: min(100%, 420px);
  height: 22px;
  justify-self: center;
  border-radius: 2px;
  background: repeating-linear-gradient(90deg, var(--deck-well) 0 4px, #ffffff08 4px 5px, transparent 5px 10px);
  opacity: .7;
}
.deck-settings { background: var(--deck-key); border-color: var(--deck-edge); }
.deck-grid {
  display: grid;
  grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
  grid-template-rows: minmax(0, 1fr);
  gap: 1px;
  padding: 12px var(--deck-gutter);
  overflow: auto;
}
.deck-module {
  min-width: 0;
  min-height: 0;
  padding: clamp(10px, 1.4vw, 20px);
  display: grid;
  grid-template-rows: auto minmax(0, 1fr) auto;
  gap: 10px;
  border: 1px solid var(--deck-edge);
  border-radius: 6px 0 0 6px;
  background: var(--deck-panel);
  box-shadow: inset 0 1px #ffffff12;
}
.signal-panel { grid-template-rows: auto minmax(0, 1fr); border-radius: 0 6px 6px 0; }
.signal-body {
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
  overflow: auto;
  padding: 3px;
}
.signal-body > * { flex-shrink: 0; }
.service-keys { display: grid; gap: 6px; }
.module-title {
  color: var(--deck-ink);
  display: flex;
  align-items: center;
  gap: 10px;
}
.module-title span {
  color: var(--deck-accent);
  padding: 2px 5px;
  border: 1px solid var(--deck-edge);
  background: var(--deck-well);
  border-radius: 3px;
}
.module-title::after {
  content: "";
  height: 1px;
  flex: 1;
  background: linear-gradient(90deg, var(--deck-edge), transparent);
}
.standby {
  flex: 1 0 auto;
  display: grid;
  align-content: center;
  gap: 12px;
  padding: clamp(16px, 3vw, 42px);
  border: 1px solid var(--deck-edge);
  border-radius: 4px;
  background: radial-gradient(ellipse at 0% 0%, var(--deck-panel), transparent 80%), var(--deck-well);
  color: var(--deck-muted);
}
.standby-kicker span {
  color: var(--deck-muted);
  margin-left: 10px;
}
.standby-tracks {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 8px;
  margin-top: 10px;
}
.standby-tracks span {
  display: grid;
  gap: 4px;
  padding-block: 8px;
  border-top: 2px solid var(--deck-edge);
}
.standby-tracks b { color: var(--deck-accent); }
.standby-kicker, .section-readout span:first-child { color: var(--deck-accent); }
.standby-title { color: var(--deck-ink); font-size: clamp(1.4rem, 3vw, 2.4rem); font-weight: 700; line-height: 1.05; }
.section-readout {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 3px 12px;
  padding: 7px 9px;
  border: 1px solid var(--deck-edge);
  border-radius: 4px;
  background: var(--deck-well);
}
.deck-message { font-size: .875rem; overflow-wrap: anywhere; }
.deck-footer {
  padding-inline: var(--deck-gutter);
  display: flex;
  gap: 10px;
  justify-content: space-between;
  align-items: center;
  background: var(--deck-well);
  border-top: 1px solid var(--deck-edge);
  color: var(--deck-muted);
}
.deck-footer i {
  display: inline-block;
  width: 6px;
  height: 6px;
  margin-right: 7px;
  border-radius: 50%;
  background: var(--deck-accent);
  box-shadow: 0 0 7px var(--deck-accent);
}
.deck-recents {
  min-width: 0;
  padding: 6px var(--deck-gutter);
  border-top: 1px solid var(--deck-edge);
  background: var(--deck-panel);
}
@media (max-width: 799px) {
  .deck-grid {
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: clamp(290px, 61dvh, 440px) 560px;
    gap: 8px;
  }
  .deck-module, .signal-panel { border-radius: 6px; }
  .deck-grille { display: none; }
  .deck-header { grid-template-columns: 1fr auto auto; }
}
@media (max-height: 480px) and (min-width: 800px) {
  .deck-grid { grid-template-rows: minmax(290px, 1fr); }
}
</style>


