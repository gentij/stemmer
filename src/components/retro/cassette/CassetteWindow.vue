<template>
  <div class="relative w-[86%] h-[60%]">
    <!-- Window Background -->
    <svg
      class="w-full h-full absolute"
      viewBox="0 0 292 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d="M275.224 0.75L291.25 14.3477V119.25H0.75V14.3398L16.2822 0.75H275.224Z"
        :fill="theme.windowBg"
        :stroke="theme.windowStroke"
        stroke-width="1.5"
      />
    </svg>

    <!-- Tape Section -->
    <div class="absolute inset-0 p-[1.5%]">
      <!-- Pink Tape Top -->
      <svg
        class="w-full h-[47%] absolute top-0"
        viewBox="0 0 284 56"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M0 11.5L13.5 0H270.5L284 11.5V56H142H0V11.5Z"
          :fill="theme.tapeColor"
        />
      </svg>

      <!-- Decorative Lines -->
      <div
        class="absolute top-[17%] left-0 w-[14%] h-[3.5%]"
        :style="{ backgroundColor: theme.tapeAccent }"
      ></div>
      <div
        class="absolute top-[22%] right-0 w-[14%] h-[3.5%]"
        :style="{ backgroundColor: theme.tapeAccent }"
      ></div>
      <div
        class="absolute top-[28%] left-0 w-[49%] h-[3.5%]"
        :style="{ backgroundColor: theme.tapeAccent }"
      ></div>
      <div
        class="absolute top-[11.5%] right-0 w-[49%] h-[3.5%]"
        :style="{ backgroundColor: theme.tapeAccent }"
      ></div>

      <div class="tape-label w-full h-[47%] absolute bottom-0">
        <img class="size-full object-cover" :src="theme.tapeBottomImage" alt="" />
      </div>

      <!-- Control Panel -->
      <div
        class="absolute top-[30%] left-[16%] w-[68%] h-[40%] rounded-full border-2 flex items-center justify-evenly"
        :style="{
          borderColor: theme.controlBorder,
          backgroundColor: theme.controlBg,
        }"
      >
        <CassetteReel :theme="theme" :is-playing="isPlaying" :is-skipping="isSkipping" />

        <div class="w-[36%] h-[23%] rounded-sm border border-white/25 bg-black/60 shadow-inner"></div>

        <CassetteReel :theme="theme" :is-playing="isPlaying" :is-skipping="isSkipping" />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { CassetteTheme } from "@/types/retro/cassete.interface";
import CassetteReel from "./CassetteReel.vue";
defineProps<{ theme: CassetteTheme; isPlaying: boolean; isSkipping?: boolean }>();
</script>

<style scoped>
.tape-label {
  isolation: isolate;
  background: linear-gradient(100deg, var(--deck-accent), color-mix(in srgb, var(--deck-accent) 55%, var(--deck-housing)));
}
.tape-label img { mix-blend-mode: soft-light; opacity: .55; }
</style>
