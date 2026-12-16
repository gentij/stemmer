<template>
  <fieldset class="finish-keys">
    <legend class="sr-only">Deck finish</legend>
    <label v-for="theme in themes" :key="theme.id" class="finish-key">
      <input
        type="radio"
        name="deck-theme"
        class="sr-only"
        :value="theme.id"
        :checked="theme.id === selected"
        @change="$emit('themeChange', theme.id)"
      />
      <i aria-hidden="true" :style="{ background: theme.housingColor, borderColor: theme.borderColor }"></i>
      {{ theme.name }}
    </label>
  </fieldset>
</template>

<script setup lang="ts">
import type { CassetteTheme } from "@/types/retro/cassete.interface";

defineProps<{ themes: CassetteTheme[]; selected: string }>();
defineEmits<{ (e: "themeChange", value: string): void }>();
</script>

<style scoped>
.finish-keys { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 140px), 1fr)); gap: 7px; }
.finish-key {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 9px;
  min-height: 36px;
  border: 1px solid var(--deck-edge);
  border-radius: 3px;
  background: var(--deck-well);
  color: var(--deck-muted);
  font: 600 .72rem ui-monospace, monospace;
  cursor: pointer;
}
.finish-key i { width: 13px; height: 13px; flex: 0 0 13px; border: 2px solid; border-radius: 50%; }
.finish-key:has(:checked) { border-color: var(--deck-accent); background: var(--deck-key); color: var(--deck-ink); }
.finish-key:has(:focus-visible) { outline: 2px solid var(--deck-accent); outline-offset: 2px; }
</style>
