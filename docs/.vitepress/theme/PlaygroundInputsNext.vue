<script setup lang="ts">
import type { Component } from "vue";

import defaultSchema from "../../../packages/config/cssdoc.schema.json?raw";
import { presets as defaultPresets } from "./presets.ts";
import type { Preset } from "./presets.ts";

defineProps<{ playground: Component; schema?: string; presets?: Record<string, Preset> }>();
</script>

<template>
  <component
    :is="playground"
    :schema-json="schema ?? defaultSchema"
    :presets="presets ?? defaultPresets"
  />
</template>
