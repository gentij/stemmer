import { computed, ref } from "vue";
import {
  STEM_IDS, type ExtractionResult, type StemExport, type ExtractionRange, type StemId,
} from "../types/extraction.ts";

export interface RecentFile {
  path: string;
  name: string;
  outputPath: string;
  processedAt: number;
  stems?: StemExport[];
  range?: ExtractionRange | null;
}

const STORAGE_KEY = "stemmer-recent-files";
const MAX_RECENT_FILES = 5;
const sharedFiles = ref<RecentFile[]>([]);
let initialized = false;

function readStemExports(value: unknown): StemExport[] | null {
  if (!Array.isArray(value) || !value.length || value.length > STEM_IDS.length) return null;
  const stems: StemExport[] = [];
  const knownIds: readonly string[] = STEM_IDS;
  for (const entry of value) {
    if (!entry || typeof entry !== "object") return null;
    const { stem, path } = entry as Record<string, unknown>;
    if (typeof stem !== "string" || !knownIds.includes(stem) ||
        typeof path !== "string" || !path || stems.some((item) => item.stem === stem)) {
      return null;
    }
    stems.push({ stem: stem as StemId, path });
  }
  return stems;
}

function sanitizeRecentFile(value: unknown): RecentFile | null {
  if (!value || typeof value !== "object") return null;
  const { path, name, outputPath, processedAt, stems: storedStems, range: storedRange } =
    value as Record<string, unknown>;
  if (typeof path !== "string" || !path || typeof name !== "string" ||
    typeof outputPath !== "string" || typeof processedAt !== "number" ||
    !Number.isFinite(processedAt)) return null;
  const base = { path, name, outputPath, processedAt };
  if (storedStems === undefined && storedRange === undefined) return base;

  // A damaged extraction record must not be mistaken for an older full export.
  const stems = readStemExports(storedStems);
  if (!stems || !outputPath) return null;
  if (storedRange === null) return { ...base, stems, range: null };
  if (!storedRange || typeof storedRange !== "object") return null;
  const { startMs, endMs } = storedRange as Partial<ExtractionRange>;
  if (typeof startMs !== "number" || typeof endMs !== "number" ||
    !Number.isSafeInteger(startMs) || !Number.isSafeInteger(endMs) ||
    startMs < 0 || endMs <= startMs) return null;
  return { ...base, stems, range: { startMs, endMs } };
}

function readStoredFiles(): RecentFile[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.map(sanitizeRecentFile).filter((file): file is RecentFile => file !== null)
      : [];
  } catch (error) {
    console.error("Failed to load recent files:", error);
    return [];
  }
}

function saveRecentFiles(files: RecentFile[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(files));
  } catch (error) {
    console.error("Failed to save recent files:", error);
  }
}

export function recentFileKey(file: Pick<RecentFile, "path" | "outputPath"> & {
  stems?: StemExport[];
  range?: ExtractionRange | null;
}): string {
  const stems = (file.stems ?? [])
    .map(({ stem, path }) => [stem, path])
    .sort(([first], [second]) => first.localeCompare(second));
  const range = file.range ? [file.range.startMs, file.range.endMs] : null;
  return JSON.stringify([file.path, file.outputPath, range, stems]);
}

export function useRecentFiles() {
  if (!initialized) {
    sharedFiles.value = readStoredFiles();
    initialized = true;
  }

  const recentFiles = computed(() => sharedFiles.value.slice(0, MAX_RECENT_FILES));

  function addRecentFile(path: string, name: string, result: ExtractionResult) {
    const file: RecentFile = {
      path,
      name,
      outputPath: result.outputPath,
      processedAt: Date.now(),
      stems: result.stems,
      range: result.range,
    };
    const key = recentFileKey(file);
    sharedFiles.value = [
      file,
      ...sharedFiles.value.filter((entry) => recentFileKey(entry) !== key),
    ].slice(0, MAX_RECENT_FILES);
    saveRecentFiles(sharedFiles.value);
  }

  function removeRecentFile(file: RecentFile) {
    const key = recentFileKey(file);
    sharedFiles.value = sharedFiles.value.filter((entry) => recentFileKey(entry) !== key);
    saveRecentFiles(sharedFiles.value);
  }

  function clearRecentFiles() {
    sharedFiles.value = [];
    saveRecentFiles(sharedFiles.value);
  }

  return { recentFiles, addRecentFile, removeRecentFile, clearRecentFiles };
}
