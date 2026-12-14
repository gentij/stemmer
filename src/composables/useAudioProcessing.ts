import { computed, onBeforeUnmount, ref, watch } from "vue";
import { storeToRefs } from "pinia";
import { useAudioCoreStore } from "@/stores/audio-core.store";
import { useSplitterToolStore } from "@/stores/splitter-tool.store";
import { useSettingsStore } from "@/stores/settings.store";
import { useStemsAudioStore } from "@/stores/stems-audio.store";
import { inspectTrack } from "@/services/splitter.service";
import type { ExtractionRange, StemId } from "@/types/extraction";

export function useAudioProcessing() {
  const audioStore = useAudioCoreStore();
  const { audioPath } = storeToRefs(audioStore);
  const splitterStore = useSplitterToolStore();
  const {
    status, currentStage, chunkPercent, downloadProgress, writingPercent,
    currentStem, outputPath, errorMessage, result,
  } = storeToRefs(splitterStore);
  const settings = useSettingsStore();
  const stemsAudio = useStemsAudioStore();
  const { isLoading, playbackError } = storeToRefs(stemsAudio);

  const currentTrack = computed(() => audioPath.value?.split(/[\\/]/).pop() || "No Track Loaded");
  const showStems = computed(() => status.value === "finished");
  const showUpload = computed(() => status.value === "idle" || status.value === "error");
  const isProcessing = computed(() => splitterStore.isProcessing);
  const processingMessage = computed(() => {
    if (status.value === "downloading") return `Downloading model… ${downloadProgress.value}%`;
    if (status.value === "writing") return `Writing stems… ${writingPercent.value}%`;
    if (chunkPercent.value !== null) return `Separating audio… ${chunkPercent.value}%`;
    return "Processing audio…";
  });
  const progress = computed(() => {
    if (status.value === "downloading") return downloadProgress.value;
    if (status.value === "writing") return writingPercent.value;
    return chunkPercent.value ?? 0;
  });

  const durationMs = ref(0);
  const inspecting = ref(false);
  const inspectionError = ref("");
  const selectionKey = ref(0);
  let generation = 0;

  function resetInspection() {
    generation++;
    durationMs.value = 0;
    inspecting.value = false;
    inspectionError.value = "";
  }

  watch(audioPath, resetInspection, { flush: "sync" });
  onBeforeUnmount(resetInspection);

  async function inspectSelection() {
    const input = audioPath.value;
    if (!input || inspecting.value || durationMs.value) return;
    const request = ++generation;
    inspecting.value = true;
    inspectionError.value = "";
    try {
      const { durationMs: duration } = await inspectTrack(input);
      if (request === generation) durationMs.value = duration;
    } catch (error) {
      if (request === generation) {
        inspectionError.value = error instanceof Error ? error.message : String(error);
      }
    } finally {
      if (request === generation) inspecting.value = false;
    }
  }

  function selectTrack(path: string | null) {
    if (isProcessing.value) return;
    stemsAudio.reset();
    splitterStore.resetProgress();
    audioStore.reset();
    audioStore.audioPath = path;
    resetInspection();
    selectionKey.value++;
  }

  function extract(range: ExtractionRange | null, stems: StemId[]) {
    const input = audioPath.value;
    if (!input || isProcessing.value) return;
    stemsAudio.reset();
    void splitterStore.extract({
      input,
      output: settings.outputDirectory,
      range,
      stems,
      acceleration: {
        mode: settings.accelerationMode,
        preferredProvider: settings.preferredProvider,
      },
    });
  }

  watch([result, status], ([extraction, currentStatus]) => {
    if (extraction && currentStatus === "finished") void stemsAudio.loadStems(extraction.stems);
  }, { immediate: true });

  return {
    currentTrack, showStems, showUpload, isProcessing, processingMessage, progress,
    status, currentStage, currentStem, outputPath, result, errorMessage,
    isLoading, playbackError, durationMs, inspecting, inspectionError, selectionKey,
    inspectSelection, selectTrack, extract,
  };
}
