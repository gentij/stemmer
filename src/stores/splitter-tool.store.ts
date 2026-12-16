import { defineStore } from "pinia";
import { useAudioCoreStore } from "./audio-core.store";
import { useSettingsStore } from "./settings.store";
import { extractStems, type ExtractStemsParams } from "@/services/splitter.service";
import { STEM_IDS, type ExtractionResult } from "@/types/extraction";
import { useRecentFiles } from "@/composables/useRecentFiles";
import { listen } from "@tauri-apps/api/event";

export type ProcessingStatus = "idle" | "downloading" | "processing" | "writing" | "finished" | "error";

type NativeProgress =
  | { kind: "download"; downloaded: number; total: number }
  | { kind: "stage"; stage: string }
  | { kind: "chunks"; done: number; total: number; percent: number }
  | { kind: "writing"; stem: string; percent: number };

interface ProgressState {
  status: ProcessingStatus;
  
  downloadedBytes: number;
  totalBytes: number;
  
  currentStage: string;
  chunkPercent: number | null;
  
  currentStem: string;
  writingPercent: number;
  
  errorMessage: string;
  
  outputPath: string;
  result: ExtractionResult | null;
}

export const useSplitterToolStore = defineStore("splitterTool", {
  state: (): ProgressState => ({
    status: "idle",
    downloadedBytes: 0,
    totalBytes: 0,
    currentStage: "",
    chunkPercent: null,
    currentStem: "",
    writingPercent: 0,
    errorMessage: "",
    outputPath: "",
    result: null,
  }),

  getters: {
    canProcess(): boolean {
      const audio = useAudioCoreStore();
      const settings = useSettingsStore();
      return !!audio.audioPath && audio.isReady && settings.hasValidOutputDirectory && this.status === "idle";
    },

    isProcessing(): boolean {
      return this.status !== "idle" && this.status !== "finished" && this.status !== "error";
    },

    downloadProgress(): number {
      if (this.totalBytes === 0) return 0;
      return Math.round((this.downloadedBytes / this.totalBytes) * 100);
    },

    hasError(): boolean {
      return this.status === "error";
    },

    isFinished(): boolean {
      return this.status === "finished";
    },
  },

  actions: {
    resetProgress() {
      if (this.isProcessing) return;
      this.status = "idle";
      this.downloadedBytes = 0;
      this.totalBytes = 0;
      this.currentStage = "";
      this.chunkPercent = null;
      this.currentStem = "";
      this.writingPercent = 0;
      this.errorMessage = "";
      this.outputPath = "";
      this.result = null;
    },

    async split() {
      const audioStore = useAudioCoreStore();
      const settingsStore = useSettingsStore();
      if (!audioStore.audioPath) return;
      return await this.extract({
        input: audioStore.audioPath,
        output: settingsStore.outputDirectory,
        range: null,
        stems: [...STEM_IDS],
        acceleration: {
          mode: settingsStore.accelerationMode,
          preferredProvider: settingsStore.preferredProvider,
        },
      });
    },

    async extract(params: ExtractStemsParams): Promise<ExtractionResult | null> {
      if (this.isProcessing) return null;
      if (!useSettingsStore().hasValidOutputDirectory) {
        this.status = "error";
        this.errorMessage = "Choose an output folder in Settings before extracting.";
        return null;
      }
      this.resetProgress();
      this.status = "processing";
      let unlisten: (() => void) | undefined;
      let active = true;
      try {
        unlisten = await listen<NativeProgress>("split-progress", ({ payload }) => {
          if (!active) return;
          switch (payload.kind) {
            case "download":
              this.status = "downloading";
              this.downloadedBytes = payload.downloaded;
              this.totalBytes = payload.total;
              break;
            case "stage":
              this.status = "processing";
              this.currentStage = payload.stage;
              this.chunkPercent = null;
              break;
            case "chunks":
              this.status = "processing";
              this.currentStage = "infer";
              this.chunkPercent = Math.round(payload.percent);
              break;
            case "writing":
              this.status = "writing";
              this.currentStem = payload.stem;
              this.writingPercent = Math.round(payload.percent);
              break;
          }
        });
        const result = await extractStems(params);
        const name = params.input.split(/[\\/]/).pop() || params.input;
        useRecentFiles().addRecentFile(params.input, name, result);
        this.result = result;
        this.outputPath = result.outputPath;
        this.status = "finished";
        return result;
      } catch (error: unknown) {
        this.status = "error";
        this.errorMessage = error instanceof Error ? error.message : String(error);
        return null;
      } finally {
        active = false;
        unlisten?.();
      }
    },
  },
});
