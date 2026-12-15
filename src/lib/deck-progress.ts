export type DeckPhaseId = "prepare" | "separate" | "export";
export type DeckPhaseState = "complete" | "active" | "pending";

export interface DeckPhase {
  id: DeckPhaseId;
  label: string;
  state: DeckPhaseState;
}

export interface DeckProgress {
  activePhase: DeckPhaseId;
  phases: DeckPhase[];
  detail: string;
  label: string;
  percent?: number;
}

type ProcessingStatus = "idle" | "downloading" | "processing" | "writing" | "finished" | "error";

const phaseOrder: DeckPhaseId[] = ["prepare", "separate", "export"];
const phaseLabels: Record<DeckPhaseId, string> = {
  prepare: "Prepare",
  separate: "Separate",
  export: "Export",
};

function phaseFor(status: ProcessingStatus, stage: string): DeckPhaseId {
  const normalized = stage.toLowerCase();
  if (status === "writing" || ["write_stems", "writing", "postprocess", "finalize"].includes(normalized)) {
    return "export";
  }
  if (["infer", "chunks"].includes(normalized)) return "separate";
  return "prepare";
}

function detailFor(status: ProcessingStatus, stage: string, stem: string): string {
  const normalized = stage.toLowerCase();
  if (status === "downloading") return "Downloading the separation model";
  if (status === "writing" || normalized === "writing") {
    return stem ? `Writing ${stem} stem` : "Writing separated stems";
  }
  if (normalized === "resolve_model") return "Loading AI model into memory";
  if (normalized === "engine_preload") return "Preparing audio processing engine";
  if (normalized === "read_audio") return "Reading and analyzing audio";
  if (normalized === "infer" || normalized === "chunks") return "Separating audio into stems";
  if (["write_stems", "postprocess"].includes(normalized)) return "Preparing separated stems for export";
  if (normalized === "finalize") return "Finalizing the export";
  return "Preparing audio for separation";
}

export function mapDeckProgress(
  status: ProcessingStatus,
  stage = "",
  percent?: number,
  currentStem = "",
): DeckProgress {
  const activePhase = phaseFor(status, stage);
  const activeIndex = phaseOrder.indexOf(activePhase);
  const phases = phaseOrder.map((id, index) => ({
    id,
    label: phaseLabels[id],
    state: index < activeIndex ? "complete" : index === activeIndex ? "active" : "pending",
  })) as DeckPhase[];
  const scopedPercent = activePhase === "separate" || (activePhase === "prepare" && status === "downloading")
    ? (Number.isFinite(percent) ? Math.max(0, Math.min(100, percent as number)) : undefined)
    : undefined;

  return {
    activePhase,
    phases,
    detail: detailFor(status, stage, currentStem),
    label: activePhase === "prepare" && status === "downloading" ? "Model download" : phaseLabels[activePhase],
    ...(scopedPercent === undefined ? {} : { percent: scopedPercent }),
  };
}
