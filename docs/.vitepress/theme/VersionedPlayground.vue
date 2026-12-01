<script setup lang="ts">
import { computed, defineAsyncComponent } from "vue";

import { docsVersions } from "../versions.ts";
import type { Preset } from "./presets.ts";

const props = defineProps<{
  version: keyof typeof docsVersions.versions;
  schema?: string;
  presets?: Record<string, Preset>;
}>();

const versions = {
  "0.18": {
    playground: defineAsyncComponent(() => import("./Playground018.vue")),
    inputs: defineAsyncComponent(() => import("./PlaygroundInputs018.vue")),
  },
  "0.20": {
    playground: defineAsyncComponent(() => import("./Playground020.vue")),
    inputs: defineAsyncComponent(() => import("./PlaygroundInputs020.vue")),
  },
  "1.0.0": {
    playground: defineAsyncComponent(() => import("./CssdocPlayground.vue")),
    inputs: defineAsyncComponent(() => import("./PlaygroundInputsNext.vue")),
  },
};
const selected = computed(() => {
  const version = versions[props.version];
  if (!version) throw new Error(`Unknown playground version: ${props.version}`);
  return version;
});
</script>

<template>
  <p>Playground runtime: {{ docsVersions.versions[version].release }}</p>
  <component
    :is="selected.inputs"
    :key="version"
    :playground="selected.playground"
    :schema="schema"
    :presets="presets"
  />
</template>
