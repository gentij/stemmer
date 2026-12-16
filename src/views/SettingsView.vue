<script setup lang="ts">
import { onMounted } from "vue";
import { useSettingsStore } from "@/stores/settings.store";
import RetroCassetteSettings from "@/components/retro/settings/RetroCassetteSettings.vue";

const settingsStore = useSettingsStore();
onMounted(async () => {
  await settingsStore.initialize();
});
</script>

<template>
  <RetroCassetteSettings />
</template>
