<template>
  <div class="output-port">
    <div class="socket">
      <i aria-hidden="true"></i>
      <div class="path"><span>WAV destination</span><p>{{ outputDirectory || "Not configured" }}</p></div>
    </div>
    <p v-if="hasProblematicPath" class="path-warning">The selected folder may have write restrictions.</p>
    <div class="output-actions">
      <button type="button" @click="$emit('selectDirectory')">Browse folders</button>
      <button type="button" @click="$emit('resetDirectory')">Use default</button>
    </div>
    <p>Exports go into subfolders named after the input track.</p>
  </div>
</template>

<script setup lang="ts">
defineProps<{ outputDirectory: string; hasProblematicPath: boolean }>();
defineEmits<{
  (e: "selectDirectory"): void;
  (e: "resetDirectory"): void;
}>();
</script>

<style scoped>
.output-port { display: grid; gap: 9px; color: var(--deck-muted); font: .74rem/1.45 ui-monospace, monospace; }
.socket { display: flex; align-items: center; gap: 12px; padding: 10px; border: 1px solid var(--deck-edge); border-radius: 3px; background: var(--deck-well); }
.socket i {
  width: 21px;
  height: 21px;
  flex: 0 0 21px;
  border: 2px solid var(--deck-edge);
  border-radius: 50%;
  box-shadow: inset 0 0 0 4px var(--deck-key);
  background: var(--deck-well);
}
.path { min-width: 0; }
.path span { color: var(--deck-accent); font-weight: 700; }
.path p { overflow-wrap: anywhere; }
.path-warning { color: #ffe09b; }
.output-actions { display: flex; gap: 7px; flex-wrap: wrap; }
button {
  padding: 7px 10px;
  border: 1px solid var(--deck-edge);
  border-radius: 3px;
  background: var(--deck-key);
  color: var(--deck-ink);
  cursor: pointer;
}
button:hover { border-color: var(--deck-accent); }
button:focus-visible { outline: 2px solid var(--deck-accent); outline-offset: 2px; }
</style>
