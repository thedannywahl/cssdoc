<script setup lang="ts">
import type { Diagnostic } from "@cssdoc/providers-020";

import type { HistoricalEntry, HistoricalRuntime } from "./historical-runtime.ts";
import HistoricalPlaygroundEntry from "./HistoricalPlaygroundEntry.vue";
import PlaygroundFindings from "./playground/components/PlaygroundFindings.vue";

defineProps<{
  entries: HistoricalEntry[];
  assignedValues: Record<string, string>;
  diagnostics: Diagnostic[];
  error: string | undefined;
  toMermaid: HistoricalRuntime["toMermaid"];
  mdnUrlForType: HistoricalRuntime["mdnUrlForType"];
}>();
</script>

<template>
  <div class="pg__cell pg__resolved">
    <p v-if="error" class="pg__error">⚠ {{ error }}</p>
    <HistoricalPlaygroundEntry
      v-for="entry in entries"
      :key="entry.name"
      :entry="entry"
      :assigned-values="assignedValues"
      :to-mermaid="toMermaid"
      :mdn-url-for-type="mdnUrlForType"
    />
    <PlaygroundFindings :diagnostics="diagnostics" :error="error" />
  </div>
</template>

<style scoped src="./styles/playground.css"></style>
