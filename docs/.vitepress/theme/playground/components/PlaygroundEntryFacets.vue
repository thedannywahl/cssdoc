<script setup lang="ts">
import { computed } from "vue";

import type { HistoricalRuntime } from "../../historical-runtime.ts";
import type { PlaygroundEntry } from "../model/playground-entry.ts";
import { block, inline } from "../model/playground-prose.ts";
import PlaygroundMembers from "./PlaygroundMembers.vue";
import PlaygroundProperties from "./PlaygroundProperties.vue";

const props = defineProps<{
  entry: PlaygroundEntry & {
    accessibility?: string;
    shadowParts?: Array<{ name: string; description?: string }>;
    prose?: ReadonlyArray<{ tag: string; remarkKind?: string; text: string; enabled?: boolean }>;
  };
  assignedValues: Record<string, string>;
  mdnUrlForType?: HistoricalRuntime["mdnUrlForType"];
}>();
const accessibility = computed(
  () =>
    props.entry.prose
      ?.filter(
        (item) => item.tag === "remarks" && item.remarkKind === "a11y" && item.enabled !== false,
      )
      .map((item) => item.text)
      .join("\n\n") || props.entry.accessibility,
);
</script>

<template>
  <section v-if="accessibility" class="pg__facet pg__a11y">
    <h5 class="pg__facet-label">&#9855; Accessibility</h5>
    <p v-html="inline(accessibility)"></p>
  </section>
  <PlaygroundMembers :entry="entry" />
  <PlaygroundProperties
    :entry="entry"
    :assigned-values="assignedValues"
    :mdn-url-for-type="mdnUrlForType"
  />
  <section v-if="entry.examples.length" class="pg__facet">
    <h5 class="pg__facet-label">Examples</h5>
    <div
      v-for="(example, index) in entry.examples"
      :key="index"
      class="pg__example"
      v-html="block(typeof example === 'string' ? example : example.text)"
    ></div>
  </section>
</template>

<style scoped src="../../styles/playground.css"></style>
