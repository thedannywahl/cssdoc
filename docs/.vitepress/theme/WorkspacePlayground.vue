<script setup lang="ts">
import CssdocPlayground from "./CssdocPlayground.vue";
import PlaygroundInputsNext from "./PlaygroundInputsNext.vue";
import type { Preset } from "./presets.ts";

defineProps<{ schema?: string; presets?: Record<string, Preset> }>();
</script>

<template>
  <PlaygroundInputsNext :playground="CssdocPlayground" :schema="schema" :presets="presets" />
</template>
