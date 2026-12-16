export const STEM_IDS = ["vocals", "drums", "bass", "other"] as const;

export type StemId = (typeof STEM_IDS)[number];

export interface StemExport {
  stem: StemId;
  path: string;
}

export interface ExtractionRange {
  startMs: number;
  endMs: number;
}

export interface ExtractionResult {
  outputPath: string;
  stems: StemExport[];
  range: ExtractionRange | null;
}
