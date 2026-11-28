<script setup lang="ts">
import type { CssDocEntry } from "@cssdoc/core";
import { computed } from "vue";

import { inline, syntaxHtml } from "./playground-prose.ts";

const props = defineProps<{ entry: CssDocEntry; assignedValues: Record<string, string> }>();
const properties = computed(() =>
  props.entry.cssPropertiesDeclared.map((property) => {
    const assigned = props.assignedValues[property.name];
    const resolved = assigned && assigned !== property.defaultValue?.trim() ? assigned : undefined;
    const metadata = [
      {
        value: property.defaultValue,
        className: "pg__meta",
        text: `default ${property.defaultValue}`,
      },
      { value: resolved, className: "pg__pill pg__pill--resolved", text: `resolved: ${resolved}` },
    ].filter((item) => item.value);
    return { ...property, metadata };
  }),
);
</script>

<template>
  <section v-if="properties.length" class="pg__facet">
    <h5 class="pg__facet-label">Custom properties</h5>
    <div v-for="property in properties" :key="property.name" class="pg__member">
      <code>{{ property.name }}</code>
      <span v-if="property.syntax" class="pg__pill" v-html="syntaxHtml(property.syntax)"></span>
      <span v-for="item in property.metadata" :key="item.className" :class="item.className">{{
        item.text
      }}</span>
      <span
        v-if="property.description"
        class="pg__desc"
        v-html="inline(property.description)"
      ></span>
    </div>
  </section>
  <section v-if="entry.cssPropertiesConsumed.length" class="pg__facet">
    <h5 class="pg__facet-label">Consumes</h5>
    <div class="pg__member">
      <code v-for="property in entry.cssPropertiesConsumed" :key="property.name">{{
        property.name
      }}</code>
    </div>
  </section>
</template>

<style scoped src="./playground.css"></style>
