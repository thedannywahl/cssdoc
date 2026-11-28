<script setup lang="ts">
import type { CssDocEntry, CssModifier } from "@cssdoc/core";
import { computed } from "vue";

import { inline } from "./playground-prose.ts";

const props = defineProps<{ entry: CssDocEntry }>();
const facets = computed(() =>
  [
    { label: "Parts", items: props.entry.parts },
    { label: "States", items: props.entry.states },
    { label: "Slots", items: props.entry.slots },
  ].filter((facet) => facet.items.length > 0),
);

const modifierValue = (modifier: CssModifier): string =>
  `${modifier.prop ?? ""}${modifier.value ? `=${modifier.value}` : ""}`;
const deprecatedLabel = (modifier: CssModifier): string =>
  modifier.deprecated?.canonical
    ? `deprecated \u2192 ${modifier.deprecated.canonical}`
    : "deprecated";
</script>

<template>
  <section v-if="entry.modifiers.length" class="pg__facet">
    <h5 class="pg__facet-label">Modifiers</h5>
    <div v-for="modifier in entry.modifiers" :key="modifier.name" class="pg__member">
      <code>{{ modifier.name }}</code>
      <span class="pg__pill">{{ modifierValue(modifier) }}</span>
      <span v-if="modifier.deprecated" class="pg__badge">{{ deprecatedLabel(modifier) }}</span>
      <span
        v-if="modifier.description"
        class="pg__desc"
        v-html="inline(modifier.description)"
      ></span>
    </div>
  </section>
  <section v-for="facet in facets" :key="facet.label" class="pg__facet">
    <h5 class="pg__facet-label">{{ facet.label }}</h5>
    <div v-for="member in facet.items" :key="member.name" class="pg__member">
      <code>{{ member.name }}</code>
      <span v-if="member.description" class="pg__desc" v-html="inline(member.description)"></span>
    </div>
  </section>
</template>

<style scoped src="./playground.css"></style>
