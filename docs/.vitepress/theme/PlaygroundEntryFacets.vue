<script setup lang="ts">
import type { CssDocEntry } from "@cssdoc/core";

import { block, inline } from "./playground-prose.ts";
import PlaygroundMembers from "./PlaygroundMembers.vue";
import PlaygroundProperties from "./PlaygroundProperties.vue";

defineProps<{ entry: CssDocEntry; assignedValues: Record<string, string> }>();
</script>

<template>
  <section v-if="entry.accessibility" class="pg__facet pg__a11y">
    <h5 class="pg__facet-label">&#9855; Accessibility</h5>
    <p v-html="inline(entry.accessibility)"></p>
  </section>
  <PlaygroundMembers :entry="entry" />
  <PlaygroundProperties :entry="entry" :assigned-values="assignedValues" />
  <section v-if="entry.examples.length" class="pg__facet">
    <h5 class="pg__facet-label">Examples</h5>
    <div
      v-for="(example, index) in entry.examples"
      :key="index"
      class="pg__example"
      v-html="block(example)"
    ></div>
  </section>
</template>

<style scoped src="./playground.css"></style>
