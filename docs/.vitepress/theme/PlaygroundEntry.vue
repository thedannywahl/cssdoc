<script setup lang="ts">
import { type CssDocEntry, toMermaid } from "@cssdoc/core";

import { block, inline } from "./playground-prose.ts";
import PlaygroundMembers from "./PlaygroundMembers.vue";
import PlaygroundProperties from "./PlaygroundProperties.vue";

defineProps<{ entry: CssDocEntry; assignedValues: Record<string, string> }>();
</script>

<template>
  <article class="pg__entry">
    <header class="pg__entry-head">
      <code class="pg__cls">{{ entry.className }}</code>
      <span class="pg__pill">{{ entry.kind }}</span>
      <span v-if="entry.releaseStage" class="pg__pill pg__pill--stage">{{
        entry.releaseStage
      }}</span>
      <span v-if="entry.since" class="pg__pill pg__pill--stage">since {{ entry.since }}</span>
    </header>
    <p v-if="entry.summary" class="pg__summary" v-html="inline(entry.summary)"></p>
    <p v-if="entry.deprecated" class="pg__badge">deprecated &#8594; {{ entry.deprecated }}</p>
    <section v-if="entry.structure && entry.structure.length" class="pg__facet">
      <h5 class="pg__facet-label">Structure</h5>
      <p v-if="entry.structureDescription" class="pg__summary">{{ entry.structureDescription }}</p>
      <vitepress-mermaid :graph="encodeURIComponent(toMermaid(entry.structure ?? []))" />
    </section>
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
  </article>
</template>

<style scoped src="./playground.css"></style>
