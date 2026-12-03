<script setup lang="ts">
import { computed, defineAsyncComponent } from "vue";

import { docsVersions } from "../versions/versions.ts";
import type { Preset } from "./playground/model/presets.ts";

const props = defineProps<{
  version?: string;
  schema?: string;
  presets?: Record<string, Preset>;
}>();

const versions = {
  "0.18": {
    playground: defineAsyncComponent(() => import("./Playground018.vue")),
    inputs: defineAsyncComponent(() => import("./PlaygroundInputs018.vue")),
  },
  "0.19": {
    playground: defineAsyncComponent(() => import("./Playground019.vue")),
    inputs: defineAsyncComponent(() => import("./PlaygroundInputs019.vue")),
  },
  "0.20": {
    playground: defineAsyncComponent(() => import("./Playground020.vue")),
    inputs: defineAsyncComponent(() => import("./PlaygroundInputs020.vue")),
  },
};
const workspace = defineAsyncComponent(
  () => import("./playground/runtime/WorkspacePlayground.vue"),
);
const snapshots = import.meta.glob<{ default: import("vue").Component }>(
  "../../releases/*/playground/dist/playground.js",
);
const version = computed(() => props.version ?? docsVersions.next ?? docsVersions.latest);
const metadata = computed(() => {
  const entry = docsVersions.versions[version.value];
  if (!entry) throw new Error(`Unknown playground version: ${version.value}`);
  return entry;
});
const selected = computed(() => {
  const { runtime } = metadata.value;
  if (runtime === "workspace") return { component: workspace };
  if (runtime === "0.18" || runtime === "0.19" || runtime === "0.20") return versions[runtime];
  const load = snapshots[`../../${runtime}`];
  if (!load) throw new Error(`Missing playground runtime: ${runtime}`);
  return { component: defineAsyncComponent(load) };
});
</script>

<template>
  <p>Playground runtime: {{ metadata.release }}</p>
  <component
    :is="selected.component"
    v-if="'component' in selected"
    :key="version"
    :schema="schema"
    :presets="presets"
  />
  <component
    :is="selected.inputs"
    v-else
    :key="version"
    :playground="selected.playground"
    :schema="schema"
    :presets="presets"
  />
</template>
