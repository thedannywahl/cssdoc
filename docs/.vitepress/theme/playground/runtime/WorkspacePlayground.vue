<script setup lang="ts">
import CssdocPlayground from "../components/CssdocPlayground.vue";
import type { Preset } from "../model/presets.ts";
import PlaygroundInputsNext from "./PlaygroundInputsNext.vue";

defineProps<{ schema?: string; presets?: Record<string, Preset> }>();
</script>

<template>
  <PlaygroundInputsNext :playground="CssdocPlayground" :schema="schema" :presets="presets" />
</template>
