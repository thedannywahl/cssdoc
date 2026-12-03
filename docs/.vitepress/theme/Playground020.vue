<script setup lang="ts">
import { runtime } from "./historical-runtime-020.ts";
import HistoricalPlayground from "./HistoricalPlayground.vue";
import type { Preset } from "./playground/model/presets.ts";

defineProps<{ schemaJson: string; presets: Record<string, Preset> }>();
</script>

<template>
  <HistoricalPlayground
    :schema-json="schemaJson"
    :presets="presets"
    version="0.20"
    :runtime="runtime"
  />
</template>
