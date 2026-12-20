<script setup lang="ts">
import { toJson, type CssDocEntry } from "@cssdoc/core";
import type { Diagnostic } from "@cssdoc/providers";

import PlaygroundEntry from "./PlaygroundEntry.vue";
import PlaygroundFindings from "./PlaygroundFindings.vue";

defineProps<{
  entries: CssDocEntry[];
  assignedValues: Record<string, string>;
  diagnostics: Diagnostic[];
  error: string | undefined;
}>();
</script>

<template>
  <div class="pg__cell pg__resolved">
    <p v-if="error" class="pg__error">⚠ {{ error }}</p>
    <PlaygroundEntry
      v-for="entry in entries"
      :key="entry.name"
      :entry="entry"
      :assigned-values="assignedValues"
    />
    <details v-if="!error">
      <summary>Published model JSON</summary>
      <pre><code>{{ toJson(entries) }}</code></pre>
    </details>
    <PlaygroundFindings :diagnostics="diagnostics" :error="error" />
  </div>
</template>

<style scoped src="../../styles/playground.css"></style>
