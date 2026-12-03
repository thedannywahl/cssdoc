<script setup lang="ts">
import type { HistoricalEntry } from "./historical-runtime.ts";
import { inline } from "./playground/model/playground-prose.ts";

defineProps<{
  entry: Pick<
    HistoricalEntry,
    "className" | "kind" | "releaseStage" | "since" | "summary" | "deprecated"
  >;
}>();
</script>

<template>
  <header class="pg__entry-head">
    <code class="pg__cls">{{ entry.className }}</code>
    <span class="pg__pill">{{ entry.kind }}</span>
    <span v-if="entry.releaseStage" class="pg__pill pg__pill--stage">{{ entry.releaseStage }}</span>
    <span v-if="entry.since" class="pg__pill pg__pill--stage">since {{ entry.since }}</span>
  </header>
  <p v-if="entry.summary" class="pg__summary" v-html="inline(entry.summary)"></p>
  <p v-if="entry.deprecated" class="pg__badge">deprecated &#8594; {{ entry.deprecated }}</p>
</template>

<style scoped src="./styles/playground.css"></style>
