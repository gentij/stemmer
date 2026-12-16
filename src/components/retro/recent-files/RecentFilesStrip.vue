<template>
  <section class="history" aria-labelledby="history-label">
    <h2 id="history-label">Recent<br />exports</h2>
    <p v-if="!recentFiles.length" class="empty-history">Exported tracks will appear here</p>
    <div v-else class="history-strip">
      <button
        v-for="file in recentFiles"
        :key="recentFileKey(file)"
        type="button"
        :title="file.name"
        :disabled="disabled"
        @click="$emit('fileSelected', file)"
      >
        <span class="history-name">{{ file.name }}</span>
        <span class="history-details">
          {{ file.range ? `${formatClockInput(file.range.startMs)} – ${formatClockInput(file.range.endMs)}` : "Whole track" }}
          · {{ file.stems && file.stems.length !== 4 ? file.stems.map(({ stem }) => stem).join(", ") : "All stems" }}
        </span>
      </button>
    </div>
  </section>
</template>

<script setup lang="ts">
import { recentFileKey, type RecentFile } from "@/composables/useRecentFiles";
import { formatClockInput } from "@/lib/extraction-validation";

defineProps<{ recentFiles: RecentFile[]; disabled?: boolean }>();
defineEmits<{ (e: "fileSelected", file: RecentFile): void }>();
</script>

<style scoped>
.history {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  align-items: center;
  gap: clamp(8px, 2vw, 24px);
  height: 100%;
}
h2, .empty-history, button {
  font: 600 .7rem/1.3 ui-monospace, monospace;
}
h2 {
  color: var(--deck-accent);
  text-transform: uppercase;
  letter-spacing: .08em;
}
.empty-history { color: var(--deck-muted); }
.history-strip {
  display: flex;
  align-items: flex-start;
  min-width: 0;
  height: 100%;
  gap: 6px;
  overflow-x: auto;
  scrollbar-width: thin;
  scrollbar-color: var(--deck-edge) transparent;
  padding: 2px;
}
button {
  flex: 0 0 auto;
  display: grid;
  max-width: min(250px, 100%);
  padding: 4px 8px;
  border: 1px solid var(--deck-edge);
  border-radius: 3px;
  text-align: left;
  background: var(--deck-well);
  color: var(--deck-ink);
  cursor: pointer;
}
button:hover:not(:disabled) { border-color: var(--deck-accent); }
button:focus-visible { outline: 1px solid var(--deck-accent); outline-offset: 1px; }
button:disabled { opacity: .48; cursor: not-allowed; }
.history-name, .history-details { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.history-details { color: var(--deck-muted); font-size: .63rem; }
</style>
