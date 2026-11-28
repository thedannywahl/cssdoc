<script setup lang="ts">
import type { CssDocEntry } from "@cssdoc/core";
import type { Diagnostic } from "@cssdoc/providers";

import PlaygroundEntry from "./PlaygroundEntry.vue";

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
    <div class="pg__findings">
      <p v-if="!diagnostics.length && !error" class="pg__ok">✓ No lint issues</p>
      <p
        v-for="(diagnostic, index) in diagnostics"
        :key="index"
        class="pg__diag"
        :class="`pg__diag--${diagnostic.severity}`"
      >
        <code>{{ diagnostic.rule }}</code> {{ diagnostic.message }}
      </p>
    </div>
  </div>
</template>

<style scoped src="./playground.css"></style>
