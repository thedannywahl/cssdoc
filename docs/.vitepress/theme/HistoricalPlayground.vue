<script setup lang="ts">
import { computed } from "vue";

import type { HistoricalRuntime } from "./historical-runtime.ts";
import HistoricalPlaygroundOutput from "./HistoricalPlaygroundOutput.vue";
import PlaygroundLayout from "./playground/components/PlaygroundLayout.vue";
import { usePlaygroundInputs } from "./playground/model/playground-inputs.ts";
import {
  assignedValues as readAssignedValues,
  safeModel,
} from "./playground/model/playground-model.ts";
import type { Preset } from "./playground/model/presets.ts";

const props = defineProps<{
  schemaJson: string;
  presets: Record<string, Preset>;
  version: "0.18" | "0.19" | "0.20";
  runtime: HistoricalRuntime;
}>();
const { runtime } = props;
const { active, css, html, config, loadPreset, cfg } = usePlaygroundInputs(
  () => props.presets,
  runtime.resolveRuleSeverities,
  runtime.resolveNaming,
  true,
);

const model = computed(() => safeModel(() => runtime.model(css.value, cfg.value)));

const assignedValues = computed(() => readAssignedValues(() => runtime.assignments(css.value)));

const usage = computed(() => {
  try {
    return runtime.usage(css.value, html.value, cfg.value);
  } catch {
    return { bases: [], diagnostics: [] };
  }
});
</script>

<template>
  <PlaygroundLayout
    v-model:config="config"
    v-model:css="css"
    v-model:html="html"
    :active="active"
    :presets="presets"
    :schema-json="schemaJson"
    :config-error="cfg.error"
    :version="version"
    :bases="usage.bases"
    :diagnostics="usage.diagnostics"
    @select="loadPreset"
  >
    <HistoricalPlaygroundOutput
      :entries="model.entries"
      :assigned-values="assignedValues"
      :diagnostics="model.diagnostics"
      :error="model.error"
      :to-mermaid="runtime.toMermaid"
      :mdn-url-for-type="runtime.mdnUrlForType"
    />
  </PlaygroundLayout>
</template>

<style scoped src="./styles/playground.css"></style>
