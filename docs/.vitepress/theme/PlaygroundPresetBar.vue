<script setup lang="ts">
import type { Preset } from "./playground/model/presets.ts";

defineProps<{ active: string; presets: Record<string, Preset> }>();
const emit = defineEmits<{ select: [key: string] }>();
</script>

<template>
  <div class="pg__presets" role="group" aria-label="Convention preset">
    <button
      v-for="(preset, key) in presets"
      :key="key"
      type="button"
      class="pg__preset"
      :class="{ 'is-active': active === key }"
      @click="emit('select', key)"
    >
      {{ preset.label }}
    </button>
  </div>
</template>

<style scoped src="./styles/playground.css"></style>
