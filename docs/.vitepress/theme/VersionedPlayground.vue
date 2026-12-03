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
  if (version.value === docsVersions.next) return { component: workspace };
  if (metadata.value.release === "0.20.1") return versions["0.20"];
  const runtime = `releases/${metadata.value.release}/playground/dist/playground.js`;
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
