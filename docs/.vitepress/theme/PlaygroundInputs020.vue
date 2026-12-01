<script setup lang="ts">
import type { Component } from "vue";

import defaultSchema from "../../releases/0.20.1/snapshot/cssdoc.schema.json?raw";
import type { Preset } from "./presets.ts";
import { presets as defaultPresets } from "./presets020.ts";

defineProps<{ playground: Component; schema?: string; presets?: Record<string, Preset> }>();
</script>

<template>
  <component
    :is="playground"
    :schema-json="schema ?? defaultSchema"
    :presets="presets ?? defaultPresets"
  />
</template>
