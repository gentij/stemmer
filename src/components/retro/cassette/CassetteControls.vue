<template>
  <div class="transport" role="group" aria-label="Cassette playback">
    <button type="button" :disabled="disabled" aria-label="Skip backward 10 seconds" @click="$emit('back')">
      <span aria-hidden="true">◀◀</span> 10s
    </button>
    <button
      type="button"
      class="play-key"
      :disabled="disabled"
      @click="$emit('toggle')"
    >
      <span aria-hidden="true">{{ isPlaying ? "Ⅱ" : "▶" }}</span>
      {{ isPlaying ? "Pause" : "Play" }}
    </button>
    <button type="button" :disabled="disabled" aria-label="Skip forward 10 seconds" @click="$emit('forward')">
      10s <span aria-hidden="true">▶▶</span>
    </button>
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
</style>
