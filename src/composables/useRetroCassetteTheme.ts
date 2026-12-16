import { computed, ref } from "vue";
import { retroCassetteThemes, getThemeById } from "@/constants/retro/cassete";

const STORAGE_KEY = "retro-cassette-theme";
const currentThemeId = ref(getThemeById(localStorage.getItem(STORAGE_KEY) ?? "").id);
const currentTheme = computed(() => getThemeById(currentThemeId.value));

export function useRetroCassetteTheme() {
  function selectTheme(themeId: string) {
    const id = getThemeById(themeId).id;
    currentThemeId.value = id;
    localStorage.setItem(STORAGE_KEY, id);
  }

  return {
    currentThemeId,
    currentTheme,
    retroCassetteThemes,
    selectTheme,
  };
}
