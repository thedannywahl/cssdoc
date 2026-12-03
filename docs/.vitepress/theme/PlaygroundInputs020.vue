<script setup lang="ts">
import type { Component } from "vue";

import defaultSchema from "../../releases/0.20.1/snapshot/cssdoc.schema.json?raw";
import { historicalPresets } from "./historical-presets.ts";
import type { Preset } from "./playground/model/presets.ts";

const defaultPresets = historicalPresets("0.20");

defineProps<{ playground: Component; schema?: string; presets?: Record<string, Preset> }>();
</script>

<template>
  <component
    :is="playground"
    :schema-json="schema ?? defaultSchema"
    :presets="presets ?? defaultPresets"
  />
</template>
