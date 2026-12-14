import { invoke } from "@tauri-apps/api/core";
import type { AccelerationMode, PreferredProvider } from "@/stores/settings.store";
import type { ExtractionRange, ExtractionResult, StemId } from "@/types/extraction";

export interface SplitAccelerationSettings {
  mode: AccelerationMode;
  preferredProvider: PreferredProvider;
}

export interface ExtractStemsParams {
  input: string;
  output: string;
  range: ExtractionRange | null;
  stems: StemId[];
  acceleration: SplitAccelerationSettings;
}

export const inspectTrack = async (input: string): Promise<{ durationMs: number }> =>
  await invoke("inspect_track", { input });

export const extractStems = async (params: ExtractStemsParams): Promise<ExtractionResult> =>
  await invoke("extract_stems", { ...params });
