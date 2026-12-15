<template>
  <main
    class="workbench"
    :style="{
      '--deck-accent': currentTheme.tapeAccent,
      '--deck-light': currentTheme.tapeColor,
      '--deck-panel': '#202228',
      '--deck-ink': '#f4efe9',
    }"
  >
    <SynthwaveBg
      :theme="currentTheme"
      class="workbench-backdrop"
      aria-hidden="true"
    />

    <div class="chassis">
      <header class="deck-header">
        <div class="deck-brand">
          <p>ST–04 / CASSETTE WORKSTATION</p>
          <h1>STEMMER</h1>
        </div>
        <div class="deck-jacks" aria-hidden="true">
          <i v-for="n in 3" :key="n"></i>
        </div>
        <ThemeKnob
          :themes="retroCassetteThemes"
          :current-theme-id="currentTheme.id"
          compact
          @change="selectTheme"
        />
        <SettingsButton inline />
      </header>

      <div class="deck-grid">
        <section class="deck-module" aria-labelledby="tape-bay-title">
          <h2 id="tape-bay-title" class="module-title"><span>01</span> Tape bay</h2>
          <div class="tape-well">
            <Motion
              v-if="audioPath"
              :key="selectionKey"
              class="tape-carrier"
              :initial="animationsEnabled ? { y: -8, opacity: 0 } : false"
              :animate="{ y: 0, opacity: 1 }"
            >
              <CassettePlayer
                :theme="currentTheme"
                :track-name="currentTrack"
                :transport="showStems"
                :transport-disabled="isLoading || !!playbackError"
              />
            </Motion>
            <div v-else class="empty-tape" aria-hidden="true">
              <div class="empty-reels"><i></i><i></i></div>
              <span>NO CASSETTE</span>
            </div>
          </div>
          <FileUpload
            v-if="showUpload"
            :theme="currentTheme"
            :disabled="recentOpening"
            :replacement="!!audioPath"
            @file-selected="handleSelectedPath"
          />
          <ProcessingActions
            v-else-if="showStems"
            :output-path="outputPath"
            :can-reextract="!!audioPath"
            @reextract="audioPath && handleSelectedPath(audioPath)"
          />
        </section>

        <section class="deck-module signal-panel" aria-labelledby="signal-panel-title">
          <h2 id="signal-panel-title" class="module-title">
            <span>02</span> {{ showStems ? "Output mixer" : "Extraction" }}
          </h2>
          <ProcessingIndicator
            v-if="isProcessing"
            :theme="currentTheme"
            :status="status"
            :message="processingMessage"
            :progress="progress"
            :current-stage="currentStage"
            :current-stem="currentStem"
          />
          <template v-if="showStems">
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
            :theme="currentTheme"
            :track-name="currentTrack"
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
            <p class="standby-kicker">INPUT / STANDBY</p>
            <p class="standby-title">Load a track</p>
            <p>Pick an audio file to extract vocals, drums, bass, and other instruments as WAVs.</p>
          </div>
        </section>
      </div>
      <footer class="deck-footer">
        <span><i aria-hidden="true"></i>{{ isProcessing ? "Processing" : showStems ? "Export complete" : audioPath ? "Tape loaded" : "Standby" }}</span>
        <span>STEMMER BY GENTIJ</span>
      </footer>
      <div v-if="showUpload && !audioPath && recentFiles.length" class="deck-recents">
        <RecentFilesStrip
          :theme="currentTheme"
          :recent-files="recentFiles"
          @fileSelected="handleRecentFileSelected"
        />
      </div>
    </div>
  </main>
</template>

<script setup lang="ts">
import { ref, onBeforeUnmount } from "vue";
import { storeToRefs } from "pinia";
import { Motion } from "motion-v";
import CassettePlayer from "@/components/retro/cassette/Cassette.vue";
import StemControl from "@/components/retro/stems/StemMixer.vue";
import ThemeKnob from "@/components/retro/theme-knob/ThemeKnob.vue";
import SettingsButton from "@/components/SettingsButton.vue";
import FileUpload from "@/components/retro/upload/FileUpload.vue";
import ExtractionControls from "@/components/retro/extraction/ExtractionControls.vue";
import ProcessingIndicator from "@/components/retro/processing/ProcessingIndicator.vue";
import ProcessingActions from "@/components/retro/actions/ProcessingActions.vue";
import SynthwaveBg from "@/components/retro/background/Background.vue";
import RecentFilesStrip from "@/components/retro/recent-files/RecentFilesStrip.vue";
import { useRetroCassetteTheme } from "@/composables/useRetroCassetteTheme";
import { useAudioProcessing } from "@/composables/useAudioProcessing";
import { useRecentFiles } from "@/composables/useRecentFiles";
import type { RecentFile } from "@/composables/useRecentFiles";
import { useRecentFileLoader } from "@/composables/useRecentFileLoader";
import { useAudioCoreStore } from "@/stores/audio-core.store";
import { useSettingsStore } from "@/stores/settings.store";
import { formatClockInput } from "@/lib/extraction-validation";

const { currentTheme, retroCassetteThemes, selectTheme } =
  useRetroCassetteTheme();

const {
  currentTrack,
  showStems,
  showUpload,
  isProcessing,
  processingMessage,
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
const { recentFiles } = useRecentFiles();
const { loadRecentFile } = useRecentFileLoader();
const settingsStore = useSettingsStore();
const { animationsEnabled } = storeToRefs(settingsStore);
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
.workbench {
  position: relative;
  isolation: isolate;
  min-height: 100dvh;
  display: grid;
  align-content: safe center;
  padding: clamp(12px, 3vw, 40px);
  background: #100e17;
  color: var(--deck-ink);
}
.workbench-backdrop {
  position: absolute;
  inset: 0;
  z-index: -1;
  width: 100%;
  height: 100%;
  opacity: .58;
  pointer-events: none;
}
.chassis {
  width: min(100%, 1380px);
  min-width: 0;
  margin-inline: auto;
  border-radius: 16px;
  border: 1px solid #646169;
  background: linear-gradient(160deg, #39383f, #1b1b21 60%);
  box-shadow: inset 0 1px #ffffff35, 0 8px 0 #101016, 0 24px 60px #000a;
}
.deck-header {
  display: grid;
  grid-template-columns: 1fr auto auto auto;
  align-items: center;
  gap: clamp(10px, 2.5vw, 34px);
  padding: 12px clamp(12px, 2.2vw, 30px);
  border-bottom: 1px solid #111115;
  border-radius: 16px 16px 0 0;
  background: repeating-linear-gradient(0deg, #fff0 0 2px, #ffffff04 2px 3px), #28262c;
}
.deck-brand p, .module-title, .deck-footer, .section-readout, .standby-kicker, .empty-tape {
  font: 600 .7rem/1.4 ui-monospace, monospace;
  letter-spacing: .1em;
  text-transform: uppercase;
}
.deck-brand p { color: #c7c0cd; }
.deck-brand h1 {
  font-family: ui-sans-serif, sans-serif;
  font-size: clamp(1.4rem, 4.6vw, 2.8rem);
  font-weight: 800;
  line-height: 1;
  letter-spacing: .045em;
  margin-top: 4px;
}
.deck-jacks { display: flex; gap: 6px; }
.deck-jacks i {
  width: 9px;
  height: 16px;
  border-radius: 3px;
  transform: skew(-14deg);
  background: var(--deck-light);
}
.deck-jacks i:nth-child(2) { opacity: .65; }
.deck-jacks i:nth-child(3) { opacity: .36; }
.deck-grid {
  display: grid;
  grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
  gap: clamp(10px, 1.4vw, 20px);
  padding: clamp(10px, 1.4vw, 20px);
}
.deck-module {
  min-width: 0;
  padding: clamp(9px, 1.15vw, 16px);
  display: flex;
  flex-direction: column;
  gap: 10px;
  border: 1px solid #131317;
  border-radius: 9px;
  background: var(--deck-panel);
  box-shadow: inset 0 1px #ffffff1a;
}
.module-title {
  color: #ded7e2;
  display: flex;
  align-items: center;
  gap: 10px;
}
.module-title span {
  color: var(--deck-accent);
  padding: 2px 5px;
  border: 1px solid #ffffff30;
  border-radius: 3px;
}
.module-title::after {
  content: "";
  height: 5px;
  flex: 1;
  background: repeating-linear-gradient(90deg, #ffffff24 0 1px, transparent 1px 5px);
}
.tape-well {
  display: grid;
  align-content: center;
  flex: 1;
  padding: clamp(10px, 1.5vw, 20px);
  border: 1px solid #0b0c10;
  border-radius: 8px;
  box-shadow: inset 0 5px 18px #000b, 0 1px #ffffff19;
  background: repeating-linear-gradient(0deg, #0000 0 3px, #ffffff06 3px 4px), #111216;
}
.tape-carrier { width: min(100%, 445px); margin-inline: auto; }
.empty-tape {
  display: grid;
  align-content: center;
  justify-items: center;
  gap: 12%;
  margin: auto;
  width: min(100%, 445px);
  aspect-ratio: 17/10;
  border: 1px dashed #77717d;
  border-radius: 13px;
  color: #b3abb9;
}
.empty-reels {
  width: 58%;
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: linear-gradient(#494650, #494650) center/100% 1px no-repeat;
}
.empty-reels i {
  width: 24%;
  aspect-ratio: 1;
  border-radius: 50%;
  border: 1px solid #746c78;
  background: radial-gradient(circle, #77717d 0 8%, #141419 9% 34%, #4d4852 35% 38%, #141419 39%);
}
.standby {
  flex: 1;
  display: grid;
  align-content: center;
  gap: 10px;
  padding: clamp(16px, 3vw, 42px);
  border: 1px solid #101115;
  border-radius: 6px;
  background: #18191e;
  color: #c7c1cc;
}
.standby-kicker, .section-readout span:first-child { color: var(--deck-accent); }
.standby-title { color: var(--deck-ink); font-size: clamp(1.4rem, 3vw, 2.4rem); font-weight: 700; line-height: 1.05; }
.section-readout {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 3px 12px;
  padding: 7px 9px;
  border: 1px solid #090b0d;
  border-radius: 4px;
  background: #121418;
}
.deck-message { font-size: .875rem; overflow-wrap: anywhere; }
.deck-footer {
  padding: 10px clamp(12px, 2.2vw, 30px);
  display: flex;
  gap: 10px;
  justify-content: space-between;
  border-top: 1px solid #484650;
  color: #c7c0cd;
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
.deck-recents { padding: 8px clamp(12px, 2.2vw, 30px); border-top: 1px solid #484650; }
@media (max-width: 799px) {
  .deck-grid { grid-template-columns: minmax(0, 1fr); }
  .deck-jacks { display: none; }
  .deck-header { grid-template-columns: 1fr auto auto; }
}
</style>


