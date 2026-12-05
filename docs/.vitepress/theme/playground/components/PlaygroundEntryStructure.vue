<script setup lang="ts">
import { toMermaid as defaultToMermaid } from "@cssdoc/core";

import type { HistoricalEntry, HistoricalRuntime } from "../../historical-runtime.ts";

defineProps<{
  entry: Pick<HistoricalEntry, "structure" | "structureDescription">;
  toMermaid?: HistoricalRuntime["toMermaid"];
}>();
</script>

<template>
  <section v-if="entry.structure && entry.structure.length" class="pg__facet">
    <h5 class="pg__facet-label">Structure</h5>
    <p v-if="entry.structureDescription" class="pg__summary">{{ entry.structureDescription }}</p>
    <vitepress-mermaid
      :graph="encodeURIComponent((toMermaid ?? defaultToMermaid)(entry.structure))"
    />
  </section>
</template>

<style scoped src="../../styles/playground.css"></style>
