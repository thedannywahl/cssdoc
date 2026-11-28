<script setup lang="ts">
import { type CssDocEntry, toMermaid } from "@cssdoc/core";

defineProps<{ entry: CssDocEntry }>();
</script>

<template>
  <section v-if="entry.structure && entry.structure.length" class="pg__facet">
    <h5 class="pg__facet-label">Structure</h5>
    <p v-if="entry.structureDescription" class="pg__summary">{{ entry.structureDescription }}</p>
    <vitepress-mermaid :graph="encodeURIComponent(toMermaid(entry.structure))" />
  </section>
</template>

<style scoped src="./playground.css"></style>
