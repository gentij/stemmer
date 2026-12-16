<template>
  <div class="switch-bank">
    <label class="switch-row">
      <span><strong>Animations</strong><small>Movement on the deck and in its displays</small></span>
      <input type="checkbox" class="sr-only" :checked="animationsEnabled" @change="$emit('animationsToggle', ($event.target as HTMLInputElement).checked)" />
      <span class="switch-toggle" aria-hidden="true"><i></i></span>
    </label>
    <label class="switch-row">
      <span><strong>Sound effects</strong><small>Cassette and deck feedback sounds</small></span>
      <input type="checkbox" class="sr-only" :checked="soundEnabled" @change="$emit('soundToggle', ($event.target as HTMLInputElement).checked)" />
      <span class="switch-toggle" aria-hidden="true"><i></i></span>
    </label>
  </div>
</template>

<script setup lang="ts">
defineProps<{ animationsEnabled: boolean; soundEnabled: boolean }>();
defineEmits<{
  (e: "animationsToggle", enabled: boolean): void;
  (e: "soundToggle", enabled: boolean): void;
}>();
</script>

<style scoped>
.switch-bank { display: grid; gap: 7px; }
.switch-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 8px 12px;
  border: 1px solid var(--deck-edge);
  border-radius: 3px;
  background: var(--deck-well);
  cursor: pointer;
  font: .75rem/1.4 ui-monospace, monospace;
}
small { display: block; color: var(--deck-muted); }
.switch-toggle {
  display: grid;
  grid-template-columns: 1fr 1fr;
  align-items: stretch;
  flex: 0 0 36px;
  height: 19px;
  padding: 2px;
  border: 1px solid var(--deck-edge);
  border-radius: 3px;
  background: var(--deck-base);
}
.switch-toggle i {
  grid-column: 1;
  border-radius: 2px;
  background: var(--deck-edge);
  box-shadow: inset 0 1px #ffffff40;
}
input:checked + .switch-toggle i { grid-column: 2; background: var(--deck-accent); }
.switch-row:has(:focus-visible) { outline: 2px solid var(--deck-accent); outline-offset: 2px; }
</style>
