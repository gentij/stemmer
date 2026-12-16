import { basename, join } from "@tauri-apps/api/path";
import { useAudioCoreStore } from "@/stores/audio-core.store";
import { useSplitterToolStore } from "@/stores/splitter-tool.store";
import { useSettingsStore } from "@/stores/settings.store";
import { STEM_IDS } from "@/types/extraction";
import type { RecentFile } from "./useRecentFiles";
import { useToast } from "./useToast";

export function useRecentFileLoader() {
  const splitterStore = useSplitterToolStore();
  const audioStore = useAudioCoreStore();
  const settingsStore = useSettingsStore();
  const toast = useToast();

  async function loadRecentFile(file: RecentFile, canOpen: () => boolean): Promise<boolean> {
    try {
      let outputPath = file.outputPath;
      let stems = file.stems;
      if (!stems) {
        // Only older entries lack explicit paths. Construct their four
        // original filenames without opening or requiring the source audio.
        const inputName = await basename(file.path);
        const extensionStart = inputName.lastIndexOf(".");
        const inputStem = extensionStart > 0 ? inputName.slice(0, extensionStart) : inputName;
        outputPath ||= await join(settingsStore.outputDirectory, inputStem);
        stems = await Promise.all(STEM_IDS.map(async (stem) => ({
          stem,
          path: await join(outputPath, `${inputStem}_${stem}.wav`),
        })));
      }

      if (!canOpen() || splitterStore.isProcessing) return false;
      splitterStore.resetProgress();
      audioStore.reset();
      audioStore.audioPath = file.path;
      splitterStore.outputPath = outputPath;
      splitterStore.result = { outputPath, stems, range: file.range ?? null };
      splitterStore.status = "finished";
      return true;
    } catch (error) {
      console.error("Failed to load recent file:", error);
      if (canOpen()) toast.error("Could not locate the exported stems.");
      return false;
    }
  }

  return { loadRecentFile };
}
