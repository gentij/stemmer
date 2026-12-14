<template>
  <div
    class="min-h-screen flex items-center justify-center py-16 px-4 overflow-y-auto retro-background relative"
  >
    <SynthwaveBg
      :theme="currentTheme"
      class="pointer-events-none absolute inset-0 z-0 w-full h-full"
    />

    <div class="fixed top-8 left-8 z-50">
      <div class="backdrop-blur-md bg-black/20 rounded-2xl p-3 shadow-[0_8px_32px_0_rgba(0,0,0,0.4)] border border-white/10">
        <ThemeKnob
          :themes="retroCassetteThemes"
          :current-theme-id="currentTheme.id"
          @change="selectTheme"
        />
      </div>
    </div>

    <div class="fixed top-8 left-1/2 -translate-x-1/2 z-50">
      <div class="backdrop-blur-md bg-black/20 rounded-2xl p-3 shadow-[0_8px_32px_0_rgba(0,0,0,0.4)] border border-white/10">
        <AppLogo :theme="currentTheme" />
      </div>
    </div>

    <div
      v-if="showUpload && !audioPath"
      class="fixed top-48 left-1/2 -translate-x-1/2 z-40 w-full max-w-6xl px-4"
    >
      <RecentFilesStrip
        :theme="currentTheme"
        :recent-files="recentFiles"
        @fileSelected="handleRecentFileSelected"
      />
    </div>

    <div
      class="w-full max-w-6xl mx-auto space-y-6 md:space-y-8 relative z-10 flex flex-col items-center my-auto px-4 pt-24"
    >
      <Motion
        v-if="showStems || isProcessing"
        as="div"
        :key="`cassette-${renderKey}`"
        class="w-full max-w-3xl"
        :initial="animationsEnabled ? { y: 100, opacity: 0 } : { y: 0, opacity: 1 }"
        :animate="{ y: 0, opacity: 1 }"
        :transition="animationsEnabled ? {
          type: 'spring',
          stiffness: 200,
          damping: 20,
        } : { duration: 0 }"
      >
        <CassettePlayer :theme="currentTheme" :track-name="currentTrack" />
      </Motion>

      <ProcessingIndicator
        v-if="isProcessing"
        :theme="currentTheme"
        :status="status"
        :message="processingMessage"
        :progress="progress"
        :current-stage="currentStage"
        :current-stem="currentStem"
      />

      <Motion
        v-if="showStems"
        as="div"
        :key="`stems-${renderKey}`"
        class="w-full space-y-6"
        :initial="animationsEnabled ? { opacity: 0, y: 20 } : { opacity: 1, y: 0 }"
        :animate="{ opacity: 1, y: 0 }"
        :transition="animationsEnabled ? {
          type: 'spring',
          stiffness: 200,
          damping: 20,
        } : { duration: 0 }"
      >
        <p v-if="result?.range" class="text-center text-white/80 font-mono">
          Section {{ formatClockInput(result.range.startMs) }} – {{ formatClockInput(result.range.endMs) }}
        </p>
        <p v-if="isLoading" class="text-center text-white/80" role="status">Loading exported stems…</p>
        <template v-else>
          <p v-if="playbackError" class="text-center text-red-200" role="alert">{{ playbackError }}</p>
          <StemControl :theme="currentTheme" />
        </template>
        <div class="flex justify-center">
          <ProcessingActions :theme="currentTheme" :output-path="outputPath" />
        </div>
        <div v-if="audioPath" class="flex justify-center">
          <button
            type="button"
            class="rounded-lg border-2 px-4 py-2 font-mono text-sm"
            :style="{ borderColor: currentTheme.controlBorder, color: currentTheme.borderColor }"
            @click="handleSelectedPath(audioPath)"
          >
            Extract again from this track
          </button>
        </div>
      </Motion>

      <div v-if="audioPath" v-show="showUpload" class="w-full max-w-3xl">
        <ExtractionControls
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
      </div>
      <div v-if="showUpload" class="w-full max-w-3xl">
        <FileUpload
          :theme="currentTheme"
          :disabled="recentOpening"
          @file-selected="handleSelectedPath"
        />
      </div>
    </div>

    <AppFooter :theme="currentTheme" />
  </div>
</template>

<script setup lang="ts">
import { ref, watch, onBeforeUnmount } from "vue";
import { storeToRefs } from "pinia";
import { Motion } from "motion-v";
import CassettePlayer from "@/components/retro/cassette/Cassette.vue";
import StemControl from "@/components/retro/stems/StemMixer.vue";
import ThemeKnob from "@/components/retro/theme-knob/ThemeKnob.vue";
import AppLogo from "@/components/retro/logo/AppLogo.vue";
import FileUpload from "@/components/retro/upload/FileUpload.vue";
import ExtractionControls from "@/components/retro/extraction/ExtractionControls.vue";
import ProcessingIndicator from "@/components/retro/processing/ProcessingIndicator.vue";
import ProcessingActions from "@/components/retro/actions/ProcessingActions.vue";
import SynthwaveBg from "@/components/retro/background/Background.vue";
import RecentFilesStrip from "@/components/retro/recent-files/RecentFilesStrip.vue";
import AppFooter from "@/components/retro/footer/AppFooter.vue";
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

const renderKey = ref(0);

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

watch(status, (newStatus) => {
  if (newStatus === "processing" || newStatus === "finished") {
    renderKey.value++;
  }
});
</script>


