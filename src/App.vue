<script setup lang="ts">
import { watch } from "vue";
import Layout from "@/components/Layout.vue";
import { useRetroCassetteTheme } from "@/composables/useRetroCassetteTheme";

const { currentTheme } = useRetroCassetteTheme();

// Notifications are mounted outside the routed views, so keep the palette
// on the document where both the deck and visible notifications inherit it.
watch(currentTheme, (theme) => {
  const style = document.documentElement.style;
  style.setProperty("--deck-accent", theme.tapeAccent);
  style.setProperty("--deck-trim", theme.borderColor);
  style.setProperty("--deck-light", theme.tapeColor);
  style.setProperty("--deck-housing", theme.housingColor);
}, { immediate: true, flush: "sync" });
</script>

<template>
  <Layout />
</template>
