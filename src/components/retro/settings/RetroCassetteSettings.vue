<script setup lang="ts">
import { computed } from "vue";
import { useRouter } from "vue-router";
import { useSettingsStore } from "@/stores/settings.store";
import { useToast } from "@/composables/useToast";
import { open } from "@tauri-apps/plugin-dialog";
import { documentDir, join } from "@tauri-apps/api/path";
import { storeToRefs } from "pinia";
import { useRetroCassetteTheme } from "@/composables/useRetroCassetteTheme";
import ThemeSelector from "./ThemeSelector.vue";
import BehaviorControls from "./BehaviorControls.vue";
import OutputDirectoryPanel from "./OutputDirectoryPanel.vue";
import AccelerationPanel from "./AccelerationPanel.vue";
import type { AccelerationMode, PreferredProvider } from "@/stores/settings.store";

const router = useRouter();
const settingsStore = useSettingsStore();
const { outputDirectory, animationsEnabled, soundEnabled, accelerationMode, preferredProvider } = storeToRefs(settingsStore);
const { setOutputDirectory, setAnimationsEnabled, setSoundEnabled, setAccelerationMode, setPreferredProvider } = settingsStore;
const toast = useToast();
const { currentTheme, currentThemeId, retroCassetteThemes, selectTheme } = useRetroCassetteTheme();

const providerOptions: Array<{
  value: PreferredProvider;
  label: string;
  hint: string;
}> = [
  { value: "cuda", label: "CUDA", hint: "Best for NVIDIA GPUs on Linux and Windows." },
  { value: "coreml", label: "CoreML", hint: "Apple Silicon acceleration on macOS." },
  { value: "directml", label: "DirectML", hint: "Windows GPU acceleration across vendors." },
  { value: "onednn", label: "oneDNN", hint: "CPU optimizations, especially useful on x86 systems." },
  { value: "xnnpack", label: "XNNPACK", hint: "Fast CPU-side fallback, especially useful on ARM systems." },
];

const hasProblematicPath = computed(() => {
  const path = outputDirectory.value.toLowerCase();
  return (
    path.includes("/music/") ||
    path.includes("\\music\\") ||
    path.includes("/applications/") ||
    path.includes("/system/") ||
    path.includes("/library/")
  );
});

const selectOutputDirectory = async () => {
  try {
    const selected = await open({
      directory: true,
      multiple: false,
      title: "Select Output Directory",
      defaultPath: outputDirectory.value || undefined,
    });

    if (typeof selected === "string") {
      setOutputDirectory(selected);
      toast.success("Output directory updated");
    }
  } catch {
    toast.error("Failed to select directory. Please try again.");
  }
};

const handleThemeChange = (newTheme: string) => {
  selectTheme(newTheme);
  toast.success("Theme changed");
};

const handleAnimationsToggle = (enabled: boolean) => {
  setAnimationsEnabled(enabled);
  toast.info(enabled ? "Animations enabled" : "Animations disabled");
};

const handleSoundToggle = (enabled: boolean) => {
  setSoundEnabled(enabled);
  toast.info(enabled ? "Sounds enabled" : "Sounds disabled");
};

const handleAccelerationModeChange = (mode: AccelerationMode) => {
  setAccelerationMode(mode);
  toast.info("Acceleration saved. It will be used on the next extraction.");
};

const handlePreferredProviderChange = (provider: PreferredProvider) => {
  setPreferredProvider(provider);
  toast.info("Provider saved. It will be used on the next extraction.");
};

const handleResetOutputDirectory = async () => {
  try {
    const documentsPath = await documentDir();
    const defaultPath = await join(documentsPath, "Stemmer");
    setOutputDirectory(defaultPath);
    toast.success("Output directory reset to default");
  } catch {
    toast.error("Failed to reset output directory");
  }
};

</script>

<template>
  <main class="retro-deck rear-face" :style="{
    '--deck-accent': currentTheme.tapeAccent,
    '--deck-trim': currentTheme.borderColor,
    '--deck-light': currentTheme.tapeColor,
    '--deck-housing': currentTheme.housingColor,
  }">
    <header class="rear-header">
      <div class="rear-brand">
        <p class="eyebrow">ST–04 / REAR ACCESS PANEL</p>
        <h1>STEMMER <span>SETTINGS</span></h1>
      </div>
      <div class="header-vents" aria-hidden="true"></div>
      <button class="back-key" type="button" @click="router.replace({ name: 'retro-cassette' })">
        ← Back to deck
      </button>
    </header>

    <div class="rear-identification">
      <span>MODEL ST–04</span><b>STEMMER AUDIO WORKSTATION</b><span>4-CHANNEL / WAV</span>
    </div>
    <div class="rear-slots" aria-hidden="true"></div>

    <div class="settings-grid">
      <section class="settings-module">
        <h2 class="module-title"><span>01</span> Finish &amp; palette</h2>
        <ThemeSelector
          :themes="retroCassetteThemes"
          :selected="currentThemeId"
          @theme-change="handleThemeChange"
        />
      </section>
      <section class="settings-module">
        <h2 class="module-title"><span>02</span> Behavior</h2>
        <BehaviorControls :animations-enabled="animationsEnabled" :sound-enabled="soundEnabled"
          @animations-toggle="handleAnimationsToggle" @sound-toggle="handleSoundToggle" />
      </section>
      <section class="settings-module">
        <h2 class="module-title"><span>03</span> Signal routing</h2>
        <AccelerationPanel :acceleration-mode="accelerationMode"
          :preferred-provider="preferredProvider" :provider-options="providerOptions"
          @acceleration-mode-change="handleAccelerationModeChange"
          @preferred-provider-change="handlePreferredProviderChange" />
      </section>
      <section class="settings-module">
        <h2 class="module-title"><span>04</span> Output port</h2>
        <OutputDirectoryPanel :output-directory="outputDirectory"
          :has-problematic-path="hasProblematicPath" @select-directory="selectOutputDirectory"
          @reset-directory="handleResetOutputDirectory" />
      </section>
    </div>
    <footer class="rear-footer"><span><i aria-hidden="true"></i>SETTINGS SAVED AUTOMATICALLY</span><span>STEMMER BY GENTIJ</span></footer>
  </main>
</template>

<style scoped>
.rear-face { height: 100dvh; min-width: 0; display: grid; grid-template-rows: auto auto auto minmax(0, 1fr) auto; overflow: hidden; background: var(--deck-base); color: var(--deck-ink); }
.rear-header { display: grid; grid-template-columns: auto minmax(80px, 1fr) auto; align-items: center; gap: 2rem; padding: 12px clamp(14px, 2vw, 32px); border-top: 3px solid var(--deck-trim); border-bottom: 1px solid var(--deck-edge); background: repeating-linear-gradient(0deg, transparent 0 2px, #ffffff06 2px 3px), linear-gradient(115deg, var(--deck-key), var(--deck-base) 64%); }
.eyebrow, .rear-identification, .rear-footer, .module-title { font: 600 .7rem/1.4 ui-monospace, monospace; letter-spacing: .1em; text-transform: uppercase; }
.rear-brand { min-width: 0; overflow-wrap: anywhere; }
.eyebrow { color: var(--deck-muted); margin: 0; }
h1 { margin: 4px 0 0; font: 800 clamp(1.55rem, 3.5vw, 2.8rem)/1 ui-sans-serif, sans-serif; letter-spacing: .045em; }
h1 span { color: var(--deck-accent); font-size: .55em; }
.header-vents, .rear-slots { background: repeating-linear-gradient(90deg, var(--deck-well) 0 4px, #fff1 4px 5px, transparent 5px 10px); }
.header-vents { height: 20px; max-width: 360px; width: 100%; justify-self: center; }
.back-key { padding: 9px 13px; border: 1px solid var(--deck-edge); border-radius: 3px; background: var(--deck-key); color: var(--deck-ink); font: 600 .72rem ui-monospace, monospace; cursor: pointer; }
.back-key:focus-visible, button:focus-visible, select:focus-visible { outline: 2px solid var(--deck-accent); outline-offset: 2px; }
.rear-identification { display: flex; justify-content: space-between; gap: 12px; padding: 8px clamp(14px, 3vw, 42px); color: var(--deck-muted); border-bottom: 1px solid var(--deck-edge); background: var(--deck-well); }
.rear-identification b { color: var(--deck-accent); font-weight: 600; }
.rear-slots { height: 13px; margin: 12px clamp(14px, 3vw, 42px) 0; opacity: .7; }
.settings-grid { min-height: 0; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); align-content: start; gap: 10px; padding: 12px clamp(14px, 3vw, 42px); overflow: auto; }
.settings-module { min-width: 0; border: 1px solid var(--deck-edge); border-radius: 5px; padding: clamp(12px, 1.5vw, 20px); background: var(--deck-panel); box-shadow: inset 0 1px #fff1; }
.module-title { display: flex; align-items: center; gap: 9px; margin: 0 0 12px; color: var(--deck-ink); }
.module-title span { color: var(--deck-accent); padding: 2px 5px; border: 1px solid var(--deck-edge); background: var(--deck-well); border-radius: 3px; }
.module-title::after { content: ""; height: 1px; flex: 1; background: linear-gradient(90deg, var(--deck-edge), transparent); }
.rear-footer { display: flex; justify-content: space-between; gap: 12px; padding: 9px clamp(14px, 3vw, 42px); color: var(--deck-muted); border-top: 1px solid var(--deck-edge); background: var(--deck-well); }
.rear-footer i { display: inline-block; width: 6px; height: 6px; margin-right: 7px; border-radius: 50%; background: var(--deck-accent); box-shadow: 0 0 7px var(--deck-accent); }
@media (max-width: 760px) { .rear-header { grid-template-columns: minmax(0, 1fr) auto; gap: 10px; } .header-vents { display: none; } .settings-grid { grid-template-columns: minmax(0, 1fr); } .rear-identification { flex-wrap: wrap; } }
@media (max-width: 480px) {
  .rear-brand h1 span { display: block; margin-top: 3px; }
  .rear-footer { flex-wrap: wrap; }
}
</style>
