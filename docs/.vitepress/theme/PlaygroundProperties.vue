<script setup lang="ts">
import type { CssDocEntry } from "@cssdoc/core";

import PlaygroundDeclaredProperty from "./PlaygroundDeclaredProperty.vue";

defineProps<{ entry: CssDocEntry; assignedValues: Record<string, string> }>();
</script>

<template>
  <section v-if="entry.cssPropertiesDeclared.length" class="pg__facet">
    <h5 class="pg__facet-label">Custom properties</h5>
    <PlaygroundDeclaredProperty
      v-for="property in entry.cssPropertiesDeclared"
      :key="property.name"
      :property="property"
      :assigned-value="assignedValues[property.name]"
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

<style scoped src="./playground.css"></style>
