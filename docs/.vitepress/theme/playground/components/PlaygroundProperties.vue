<script setup lang="ts">
import type { HistoricalRuntime } from "../../historical-runtime.ts";
import type { PlaygroundEntry } from "../model/playground-entry.ts";
import PlaygroundDeclaredProperty from "./PlaygroundDeclaredProperty.vue";

defineProps<{
  entry: Pick<PlaygroundEntry, "cssPropertiesDeclared" | "cssPropertiesConsumed">;
  assignedValues: Record<string, string>;
  mdnUrlForType?: HistoricalRuntime["mdnUrlForType"];
}>();
</script>

<template>
  <section v-if="entry.cssPropertiesDeclared.length" class="pg__facet">
    <h5 class="pg__facet-label">Custom properties</h5>
    <PlaygroundDeclaredProperty
      v-for="property in entry.cssPropertiesDeclared"
      :key="property.name"
      :property="property"
      :assigned-value="assignedValues[property.name]"
      :mdn-url-for-type="mdnUrlForType"
    />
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

<style scoped src="../../styles/playground.css"></style>
