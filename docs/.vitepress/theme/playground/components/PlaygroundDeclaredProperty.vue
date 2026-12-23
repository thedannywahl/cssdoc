<script setup lang="ts">
import type { CssDocEntry } from "@cssdoc/core";
import type { CssDocEntry as HistoricalEntry } from "@cssdoc/core-020";
import { mdnUrlForType as defaultMdnUrlForType } from "@cssdoc/providers";
import { computed } from "vue";

import { inline, syntaxHtml } from "../model/playground-prose.ts";

type DeclaredProperty =
  | CssDocEntry["cssPropertiesDeclared"][number]
  | HistoricalEntry["cssPropertiesDeclared"][number];
const props = defineProps<{
  property: DeclaredProperty;
  assignedValue: string | undefined;
  mdnUrlForType?: typeof defaultMdnUrlForType;
}>();
const initialValue = computed(() => {
  const { property } = props;
  if ("initialValue" in property) return property.initialValue;
  return "defaultValue" in property ? property.defaultValue : undefined;
});
const resolvedValue = computed(() => {
  const { assignedValue } = props;
  return assignedValue && assignedValue !== initialValue.value?.trim() ? assignedValue : undefined;
});
const metadata = computed(() =>
  [
    {
      value: initialValue.value,
      className: "pg__meta",
      text: `${"initialValue" in props.property ? "initial" : "default"} ${initialValue.value}`,
    },
    {
      value: resolvedValue.value,
      className: "pg__pill pg__pill--resolved",
      text: `last assignment: ${resolvedValue.value}`,
    },
  ].filter((item) => item.value),
);
</script>

<template>
  <div class="pg__member">
    <code>{{ property.name }}</code>
    <span
      v-if="property.syntax"
      class="pg__pill"
      v-html="syntaxHtml(property.syntax, mdnUrlForType ?? defaultMdnUrlForType)"
    ></span>
    <span v-for="item in metadata" :key="item.className" :class="item.className">{{
      item.text
    }}</span>
    <span v-if="property.description" class="pg__desc" v-html="inline(property.description)"></span>
  </div>
</template>

<style scoped src="../../styles/playground.css"></style>
