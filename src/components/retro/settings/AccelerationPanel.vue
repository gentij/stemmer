<template>
  <div class="routing">
    <fieldset class="routing-keys">
      <legend class="sr-only">Acceleration mode</legend>
      <label v-for="mode in modes" :key="mode.value">
        <input
          type="radio"
          class="sr-only"
          name="acceleration-mode"
          :value="mode.value"
          :checked="accelerationMode === mode.value"
          @change="$emit('accelerationModeChange', mode.value)"
        />
        {{ mode.label }}
      </label>
    </fieldset>
    <p>{{ modes.find(({ value }) => value === accelerationMode)?.hint }}</p>
    <div v-if="accelerationMode === 'provider'" class="provider">
      <label for="preferred-provider">Preferred provider</label>
      <select
        id="preferred-provider"
        :value="preferredProvider"
        aria-describedby="provider-hint"
        @change="$emit('preferredProviderChange', ($event.target as HTMLSelectElement).value as PreferredProvider)"
      >
        <option v-for="item in providerOptions" :key="item.value" :value="item.value">{{ item.label }}</option>
      </select>
      <small id="provider-hint">{{ providerOptions.find(({ value }) => value === preferredProvider)?.hint }}</small>
    </div>
    <p>If you've already extracted stems, restart Stemmer after changing acceleration settings.</p>
  </div>
</template>

<script setup lang="ts">
import type { AccelerationMode, PreferredProvider } from "@/stores/settings.store";

defineProps<{
  accelerationMode: AccelerationMode;
  preferredProvider: PreferredProvider;
  providerOptions: { value: PreferredProvider; label: string; hint: string }[];
}>();

defineEmits<{
  (e: "accelerationModeChange", value: AccelerationMode): void;
  (e: "preferredProviderChange", value: PreferredProvider): void;
}>();

const modes: { value: AccelerationMode; label: string; hint: string }[] = [
  { value: "auto", label: "Auto", hint: "Recommended. Stemmer chooses the best available backend." },
  { value: "cpu", label: "CPU only", hint: "Runs separation on the CPU without hardware acceleration." },
  { value: "provider", label: "Preferred provider", hint: "Request a specific backend when the engine starts." },
];
</script>

<style scoped>
.routing { display: grid; gap: 9px; font: .74rem/1.45 ui-monospace, monospace; }
.routing p, .provider small { color: var(--deck-muted); }
.routing-keys { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; }
.routing-keys label, select {
  padding: 7px;
  border: 1px solid var(--deck-edge);
  border-radius: 3px;
  color: var(--deck-ink);
  background: var(--deck-well);
}
.routing-keys label { display: grid; place-items: center; text-align: center; cursor: pointer; }
.routing-keys label:has(:checked) { border-color: var(--deck-accent); color: var(--deck-accent); background: var(--deck-key); }
.routing-keys label:has(:focus-visible), select:focus-visible { outline: 2px solid var(--deck-accent); outline-offset: 2px; }
.provider { display: grid; gap: 5px; }
select { color-scheme: dark; }
</style>
