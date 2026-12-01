<script setup lang="ts">
import { computed, defineAsyncComponent } from "vue";

import { docsVersions } from "../versions.ts";
import type { Preset } from "./presets.ts";

const props = defineProps<{
  version: keyof typeof docsVersions.versions;
  schema?: string;
  presets?: Record<string, Preset>;
}>();

const playground = computed(() => {
  switch (props.version) {
    case "0.18":
      return defineAsyncComponent(() => import("./Playground018.vue"));
    case "0.20":
      return defineAsyncComponent(() => import("./Playground020.vue"));
    case "1.0.0":
      return defineAsyncComponent(() => import("./CssdocPlayground.vue"));
    default:
      throw new Error(`Unknown playground version: ${props.version}`);
  }
});

const inputs = computed(() => {
  switch (props.version) {
    case "0.18":
      return defineAsyncComponent(() => import("./PlaygroundInputs018.vue"));
    case "0.20":
      return defineAsyncComponent(() => import("./PlaygroundInputs020.vue"));
    case "1.0.0":
      return defineAsyncComponent(() => import("./PlaygroundInputsNext.vue"));
    default:
      throw new Error(`Unknown playground version: ${props.version}`);
  }
});
</script>

<template>
  <p>Playground runtime: {{ docsVersions.versions[version].release }}</p>
  <component
    :is="inputs"
    :key="version"
    :playground="playground"
    :schema="schema"
    :presets="presets"
  />
</template>
