import { defineStore } from "pinia";
import { readFile } from "@tauri-apps/plugin-fs";
import type { StemExport, StemId } from "@/types/extraction";

interface StemAudio {
  id: StemId;
  name: string;
  audio: HTMLAudioElement | null;
  volume: number;
  muted: boolean;
  blobUrl: string | null;
  handlers: {
    loadedmetadata?: () => void;
    timeupdate?: () => void;
    ended?: () => void;
  };
}

const STEM_NAMES: Record<StemId, string> = {
  vocals: "Vocals",
  drums: "Drums",
  bass: "Bass",
  other: "Other",
};

const DEFAULT_VOLUMES: Record<StemId, number> = {
  vocals: 0.8,
  drums: 0.7,
  bass: 0.75,
  other: 0.65,
};

function makeStem(id: StemId): StemAudio {
  return {
    id,
    name: STEM_NAMES[id],
    audio: null,
    volume: DEFAULT_VOLUMES[id],
    muted: false,
    blobUrl: null,
    handlers: {},
  };
}

export const useStemsAudioStore = defineStore("stemsAudio", {
  state: () => ({
    stems: {
      vocals: makeStem("vocals"),
      drums: makeStem("drums"),
      bass: makeStem("bass"),
      other: makeStem("other"),
    } as Record<StemId, StemAudio>,
    activeStemIds: [] as StemId[],
    isPlaying: false,
    isStarting: false,
    isLoading: false,
    duration: 0,
    currentTime: 0,
    pauseTime: 0,
    volumesLocked: false,
    loadGeneration: 0,
    playbackGeneration: 0,
    loadKey: "",
    playbackError: "",
  }),

  getters: {
    allStemsLoaded: (state) =>
      state.activeStemIds.length > 0 &&
      state.activeStemIds.every((id) => state.stems[id].audio !== null),
    activeStems: (state) => state.activeStemIds.map((id) => state.stems[id]),
  },

  actions: {
    async loadStems(exports: StemExport[]): Promise<boolean> {
      const key = JSON.stringify(exports.map(({ stem, path }) => [stem, path]));
      if (this.loadKey === key && this.isLoading) return false;
      if (this.loadKey === key && this.allStemsLoaded && !this.playbackError) return true;
      this.reset();
      const generation = this.loadGeneration;
      this.loadKey = key;
      this.isLoading = true;
      try {
        for (const entry of exports) {
          const stem = this.stems[entry.stem];
          let url: string | undefined;
          try {
            const fileData = await readFile(entry.path);
            if (generation !== this.loadGeneration) return false;
            url = URL.createObjectURL(new Blob([fileData], { type: "audio/wav" }));
            const audio = new Audio();
            audio.volume = stem.volume;
            audio.muted = stem.muted;
            const onLoadedMetadata = () => {
              if (generation === this.loadGeneration && Number.isFinite(audio.duration)) {
                this.duration = Math.max(this.duration, audio.duration);
              }
            };
            audio.addEventListener("loadedmetadata", onLoadedMetadata);
            audio.src = url;
            stem.blobUrl = url;
            stem.audio = audio;
            stem.handlers = { loadedmetadata: onLoadedMetadata };
            this.activeStemIds.push(entry.stem);
          } catch (error) {
            if (url) URL.revokeObjectURL(url);
            console.error(`Failed to load stem ${entry.stem}:`, error);
          }
          if (generation !== this.loadGeneration) return false;
        }
      } finally {
        if (generation === this.loadGeneration) this.isLoading = false;
      }
      if (generation !== this.loadGeneration) return false;
      const clockId = this.activeStemIds[0];
      if (clockId) {
        const clock = this.stems[clockId];
        const audio = clock.audio!;
        const onTimeUpdate = () => {
          if (generation === this.loadGeneration && this.isPlaying) this.currentTime = audio.currentTime;
        };
        const onEnded = () => {
          if (generation === this.loadGeneration) {
            this.playbackGeneration++;
            this.currentTime = this.duration;
            this.pauseTime = 0;
            this.isStarting = false;
            this.isPlaying = false;
            this.activeStems.forEach((item) => item.audio?.pause());
          }
        };
        audio.addEventListener("timeupdate", onTimeUpdate);
        audio.addEventListener("ended", onEnded);
        clock.handlers.timeupdate = onTimeUpdate;
        clock.handlers.ended = onEnded;
      }
      const complete = this.activeStemIds.length === exports.length && exports.length > 0;
      if (!complete) this.playbackError = "Could not load all exported stems. Check that the WAV files are still in the output folder.";
      return complete;
    },

    async play() {
      if (this.isLoading || !this.allStemsLoaded) return;
      const playbackGeneration = ++this.playbackGeneration;
      this.isStarting = true;
      const audioElements = this.activeStems.map((stem) => stem.audio!);
      const targetTime = Math.max(0, Math.min(this.pauseTime, this.duration || Infinity));
      try {
        audioElements.forEach((audio) => {
          audio.currentTime = targetTime;
        });
        await Promise.all(audioElements.map((audio) => audio.play()));
        if (playbackGeneration !== this.playbackGeneration) return;
        this.isPlaying = true;
      } catch (error) {
        if (playbackGeneration !== this.playbackGeneration) return;
        audioElements.forEach((audio) => audio.pause());
        this.isPlaying = false;
        this.playbackError = "Could not play the exported stems.";
        console.error("Failed to start playback:", error);
      } finally {
        if (playbackGeneration === this.playbackGeneration) this.isStarting = false;
      }
    },

    pause() {
      this.playbackGeneration++;
      if (this.isPlaying) this.pauseTime = this.currentTime;
      this.activeStems.forEach((stem) => stem.audio?.pause());
      this.isPlaying = false;
      this.isStarting = false;
    },

    togglePlayPause() {
      return this.isPlaying || this.isStarting ? this.pause() : this.play();
    },

    seek(time: number) {
      if (this.isLoading || !this.allStemsLoaded || !Number.isFinite(time)) return;
      const clamped = Math.max(0, Math.min(time, this.duration));
      const wasPlaying = this.isPlaying || this.isStarting;
      if (wasPlaying) this.pause();
      this.pauseTime = clamped;
      this.currentTime = clamped;
      this.activeStems.forEach((stem) => {
        if (stem.audio) stem.audio.currentTime = clamped;
      });
      if (wasPlaying) void this.play();
    },

    skipForward(seconds = 10) { this.seek(this.currentTime + seconds); },
    skipBackward(seconds = 10) { this.seek(this.currentTime - seconds); },

    setStemVolume(stemId: string, volume: number) {
      const stem = this.stems[stemId as StemId];
      if (!stem || !this.activeStemIds.includes(stem.id)) return;
      const value = Math.max(0, Math.min(1, volume));
      const targets = this.volumesLocked ? this.activeStems : [stem];
      targets.forEach((target) => {
        target.volume = value;
        if (target.audio) target.audio.volume = value;
      });
    },

    setStemMuted(stemId: string, muted: boolean) {
      const stem = this.stems[stemId as StemId];
      if (!stem || !this.activeStemIds.includes(stem.id)) return;
      stem.muted = muted;
      if (stem.audio) stem.audio.muted = muted;
    },

    toggleMuteAll() {
      if (!this.activeStemIds.length) return;
      const muted = this.activeStems.every((stem) => stem.muted);
      this.activeStems.forEach((stem) => {
        stem.muted = !muted;
        if (stem.audio) stem.audio.muted = !muted;
      });
    },

    toggleVolumesLocked() { this.volumesLocked = !this.volumesLocked; },

    reset() {
      this.loadGeneration++;
      Object.values(this.stems).forEach((stem) => {
        if (stem.audio) {
          stem.audio.pause();
          for (const [event, handler] of Object.entries(stem.handlers)) {
            if (handler) stem.audio.removeEventListener(event, handler);
          }
          stem.audio.removeAttribute("src");
          stem.audio.load();
        }
        if (stem.blobUrl) URL.revokeObjectURL(stem.blobUrl);
        stem.audio = null;
        stem.blobUrl = null;
        stem.handlers = {};
      });
      this.activeStemIds = [];
      this.playbackGeneration++;
      this.isPlaying = false;
      this.isStarting = false;
      this.isLoading = false;
      this.loadKey = "";
      this.playbackError = "";
      this.duration = 0;
      this.currentTime = 0;
      this.pauseTime = 0;
    },
  },
});
