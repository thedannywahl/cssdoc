<script setup lang="ts">
import { computed, defineAsyncComponent, type Component } from "vue";

import { siteDocsVersions as docsVersions } from "../versions/versions.ts";
import type { Preset } from "./playground/model/presets.ts";

const props = defineProps<{
  version?: string;
  schema?: string;
  presets?: Record<string, Preset>;
}>();

// The current release line runs from pinned npm packages, so it has no release bundle yet.
const pinned: Partial<Record<string, { playground: Component; inputs: Component }>> = {
  "0.20": {
    playground: defineAsyncComponent(() => import("./Playground020.vue")),
    inputs: defineAsyncComponent(() => import("./PlaygroundInputs020.vue")),
  },
};
const workspace = defineAsyncComponent(
  () => import("./playground/runtime/WorkspacePlayground.vue"),
);
const snapshots = import.meta.glob<{ default: Component }>(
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
  const runtime = `releases/${metadata.value.release}/playground/dist/playground.js`;
  const load = snapshots[`../../${runtime}`];
  if (load) return { component: defineAsyncComponent(load) };
  const runtimeInputs = pinned[version.value];
  if (runtimeInputs) return runtimeInputs;
  throw new Error(`Missing playground runtime: ${runtime}`);
});
</script>

<template>
  <p>Playground runtime: {{ metadata.release }}</p>
  <component
    :is="selected.component"
    v-if="'component' in selected"
    :key="`runtime-${version}`"
    :schema="schema"
    :presets="presets"
  />
  <component
    :is="selected.inputs"
    v-else
    :key="`pinned-${version}`"
    :playground="selected.playground"
    :schema="schema"
    :presets="presets"
  />
</template>
