<script setup lang="ts">
import { computed } from "vue";

import type { PlaygroundEntry } from "../model/playground-entry.ts";
import PlaygroundMemberRows from "./PlaygroundMemberRows.vue";

const props = defineProps<{
  entry: Pick<PlaygroundEntry, "modifiers" | "parts" | "states" | "slots"> & {
    shadowParts?: Array<{ name: string; description?: string }>;
  };
}>();
interface MemberRow {
  name: string;
  description: string | undefined;
  value: string | undefined;
  deprecated: string | undefined;
}
interface MemberFacet {
  label: string;
  items: MemberRow[];
}

const modifierValue = (modifier: PlaygroundEntry["modifiers"][number]): string =>
  `${modifier.prop ?? ""}${modifier.value ? `=${modifier.value}` : ""}`;
const deprecatedLabel = (modifier: PlaygroundEntry["modifiers"][number]): string =>
  modifier.deprecated?.canonical
    ? `deprecated \u2192 ${modifier.deprecated.canonical}`
    : "deprecated";

const facets = computed<MemberFacet[]>(() =>
  [
    {
      label: "Modifiers",
      items: props.entry.modifiers.map((modifier) => ({
        name: modifier.name,
        description: modifier.description,
        value: modifierValue(modifier),
        deprecated: modifier.deprecated ? deprecatedLabel(modifier) : undefined,
      })),
    },
    {
      label: "Parts",
      items: props.entry.parts.map((part) => ({
        name: part.name,
        description: part.description,
        value: undefined,
        deprecated: undefined,
      })),
    },
    {
      label: "Shadow parts",
      items: (props.entry.shadowParts ?? []).map((part) => ({
        name: part.name,
        description: part.description,
        value: undefined,
        deprecated: undefined,
      })),
    },
    {
      label: "States",
      items: props.entry.states.map((state) => ({
        name: state.name,
        description: state.description,
        value: undefined,
        deprecated: undefined,
      })),
    },
    {
      label: "Slots",
      items: props.entry.slots.map((slot) => ({
        name: slot.name,
        description: slot.description,
        value: undefined,
        deprecated: undefined,
      })),
    },
  ].filter((facet) => facet.items.length > 0),
);
</script>

<template>
  <section v-for="facet in facets" :key="facet.label" class="pg__facet">
    <h5 class="pg__facet-label">{{ facet.label }}</h5>
    <PlaygroundMemberRows :items="facet.items" />
  </section>
</template>

<style scoped src="../../styles/playground.css"></style>
