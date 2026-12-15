<template>
  <div class="transport" role="group" aria-label="Cassette playback">
    <button type="button" :disabled="disabled" aria-label="Skip backward 10 seconds" aria-keyshortcuts="ArrowLeft" @click="$emit('back')">
      <span aria-hidden="true">◀◀</span> 10s
    </button>
    <button
      type="button"
      class="play-key"
      :disabled="disabled"
      aria-keyshortcuts="Space"
      @click="$emit('toggle')"
    >
      <span aria-hidden="true">{{ isPlaying ? "Ⅱ" : "▶" }}</span>
      {{ isPlaying ? "Pause" : "Play" }}
    </button>
    <button type="button" :disabled="disabled" aria-label="Skip forward 10 seconds" aria-keyshortcuts="ArrowRight" @click="$emit('forward')">
      10s <span aria-hidden="true">▶▶</span>
    </button>
    <p class="transport-hint"><kbd>Space</kbd> Play / pause <span aria-hidden="true">·</span> <kbd>←</kbd> <kbd>→</kbd> Skip 10s</p>
  </div>
</template>

<script setup lang="ts">
defineProps<{ isPlaying?: boolean; disabled?: boolean }>();
defineEmits<{ (e: "back"): void; (e: "toggle"): void; (e: "forward"): void }>();
</script>

<style scoped>
.transport { width: 100%; display: grid; grid-template-columns: 1fr 1.2fr 1fr; gap: 5px; }
button {
  min-height: 36px;
  border: 1px solid var(--deck-edge);
  border-radius: 4px;
  background: linear-gradient(var(--deck-key), var(--deck-panel));
  box-shadow: 0 2px #08090c, inset 0 1px #ffffff22;
  color: var(--deck-ink);
  font: 600 .72rem ui-monospace, monospace;
  cursor: pointer;
}
button:hover:not(:disabled) { border-color: var(--deck-accent); }
button:active:not(:disabled) { transform: translateY(1px); }
button:disabled { opacity: .45; cursor: not-allowed; }
.play-key { color: var(--deck-accent); }
.transport-hint {
  grid-column: 1 / -1;
  text-align: center;
  color: var(--deck-muted);
  font: 500 .66rem/1.4 ui-monospace, monospace;
}
kbd { color: var(--deck-accent); font: inherit; }
</style>
