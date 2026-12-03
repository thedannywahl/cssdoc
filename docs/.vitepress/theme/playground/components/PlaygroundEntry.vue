<script setup lang="ts">
import type { CssDocEntry } from "@cssdoc/core";

import PlaygroundEntryFacets from "./PlaygroundEntryFacets.vue";
import PlaygroundEntryIntro from "./PlaygroundEntryIntro.vue";
import PlaygroundEntryStructure from "./PlaygroundEntryStructure.vue";

defineProps<{ entry: CssDocEntry; assignedValues: Record<string, string> }>();
</script>

<template>
  <article class="pg__entry">
    <PlaygroundEntryIntro :entry="entry" />
    <PlaygroundEntryStructure :entry="entry" />
    <PlaygroundEntryFacets :entry="entry" :assigned-values="assignedValues" />
  </article>
</template>

<style scoped src="../../styles/playground.css"></style>
