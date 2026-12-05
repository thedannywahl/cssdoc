<script setup lang="ts">
import type { HistoricalEntry, HistoricalRuntime } from "./historical-runtime.ts";
import PlaygroundEntryFacets from "./playground/components/PlaygroundEntryFacets.vue";
import PlaygroundEntryIntro from "./playground/components/PlaygroundEntryIntro.vue";
import PlaygroundEntryStructure from "./playground/components/PlaygroundEntryStructure.vue";

defineProps<{
  entry: HistoricalEntry;
  assignedValues: Record<string, string>;
  toMermaid: HistoricalRuntime["toMermaid"];
  mdnUrlForType: HistoricalRuntime["mdnUrlForType"];
}>();
</script>

<template>
  <article class="pg__entry">
    <PlaygroundEntryIntro :entry="entry" />
    <PlaygroundEntryStructure :entry="entry" :to-mermaid="toMermaid" />
    <PlaygroundEntryFacets
      :entry="entry"
      :assigned-values="assignedValues"
      :mdn-url-for-type="mdnUrlForType"
    />
  </article>
</template>

<style scoped src="./styles/playground.css"></style>
