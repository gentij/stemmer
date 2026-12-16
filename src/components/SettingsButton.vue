<template>
  <button
    @click="navigateToSettings"
    type="button"
    class="rounded-md transition-colors border border-white/20 hover:bg-white/15"
    :class="inline ? 'p-2 bg-black/25' : 'fixed top-8 right-8 z-50 p-3 bg-white/10'"
    :aria-label="isSettings ? 'Back to cassette' : 'Open settings'"
  >
    <component
      :is="isSettings ? XIcon : SettingsIcon"
      class="w-5 h-5 text-white"
    />
  </button>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { useRouter, useRoute } from "vue-router";
import { Settings as SettingsIcon, X as XIcon } from "lucide-vue-next";

defineProps<{ inline?: boolean }>();

const router = useRouter();
const route = useRoute();

const isSettings = computed(() => route.name === "settings");

function navigateToSettings() {
  if (isSettings.value) {
    router.replace({ name: "retro-cassette" });
  } else {
    router.push({ name: "settings" });
  }
}
</script>

