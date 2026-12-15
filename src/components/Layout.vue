<script setup lang="ts">
import { RouterView, useRoute } from "vue-router";
import SettingsButton from "./SettingsButton.vue";

const route = useRoute();
</script>

<template>
  <div class="h-screen flex bg-background">
    <div class="flex-1 flex flex-col min-w-0">
      <SettingsButton v-if="route.name === 'settings'" />
      <RouterView />
    </div>
  </div>
</template>

<style scoped>
.h-screen {
  height: 100vh;
  height: 100dvh;
}
</style>
