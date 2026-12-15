<template>
  <button
    type="button"
    class="mute-key"
    :class="{ muted }"
    :style="{ '--channel-color': color }"
    :aria-label="`${muted ? 'Unmute' : 'Mute'} ${name}`"
    @click="$emit('toggle')"
  >
    <VolumeX v-if="muted" :size="18" aria-hidden="true" />
    <Volume2 v-else :size="18" aria-hidden="true" />
  </button>
</template>

<script setup lang="ts">
import { Volume2, VolumeX } from "lucide-vue-next";

defineProps<{ name: string; muted: boolean; color: string }>();
defineEmits<{ (e: "toggle"): void }>();
</script>

<style scoped>
.mute-key {
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  flex: 0 0 34px;
  border: 1px solid var(--deck-edge);
  border-radius: 4px;
  background: var(--deck-key);
  color: var(--deck-ink);
  cursor: pointer;
}
.mute-key:hover { border-color: var(--channel-color); }
.mute-key.muted {
  border-color: var(--channel-color);
  color: var(--channel-color);
  background: var(--deck-well);
}
</style>
