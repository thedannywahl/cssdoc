<script setup lang="ts">
import { parseCssDocs } from "@cssdoc/core";
import { scanClassUsages } from "@cssdoc/embedded";
import { createIndex, cssValueSites } from "@cssdoc/index";
import {
  checkClassUsage,
  checkPropertyAssignments,
  lintModel,
  resolveNaming,
  resolveRuleSeverities,
} from "@cssdoc/providers";
import { computed } from "vue";

import { usePlaygroundInputs } from "./playground/model/playground-inputs.ts";
import {
  assignedValues as readAssignedValues,
  safeModel,
} from "./playground/model/playground-model.ts";
import type { Preset } from "./playground/model/presets.ts";
import PlaygroundCssOutput from "./PlaygroundCssOutput.vue";
import PlaygroundLayout from "./PlaygroundLayout.vue";

const props = defineProps<{
  schemaJson: string;
  presets: Record<string, Preset>;
}>();
const { active, css, html, config, loadPreset, cfg } = usePlaygroundInputs(
  () => props.presets,
  resolveRuleSeverities,
  resolveNaming,
);

/** Parse + author-side lint. Malformed CSS surfaces as an error, not a crash. */
const model = computed(() =>
  safeModel(() => {
    const entries = parseCssDocs(css.value, { modifierConvention: cfg.value.convention });
    const index = createIndex(css.value, { modifierConvention: cfg.value.convention });
    return {
      entries,
      diagnostics: [
        // Model hygiene (missing summaries, drift, @structure references, …).
        ...lintModel(index, cfg.value.severities, cfg.value.naming, cfg.value.structureIgnore),
        // `--x: value` assignments must match their `@property` syntax (e.g. --tabs-gap: #F00).
        ...checkPropertyAssignments(
          cssValueSites(css.value).assignments,
          index,
          cfg.value.severities,
        ),
      ],
    };
  }),
);

/** The effective (last) `--x: value` assignment for each custom property, to flag overrides. */
const assignedValues = computed(() =>
  readAssignedValues(() => cssValueSites(css.value).assignments),
);

/** Consumer-side lint: scan the HTML's class attributes and check them against the component. */
const usage = computed(() => {
  try {
    const index = createIndex(css.value, { modifierConvention: cfg.value.convention });
    const { matcher } = index;
    const bases = new Set<string>();
    const usages: Array<{ base?: string; tokens: string[]; token: string }> = [];
    // Shared, comment-aware scanner: reads class/className/:class/class:name per element and skips
    // commented-out markup, so `<!-- <div class="tabs--gone"> -->` examples don't get flagged.
    for (const site of scanClassUsages(html.value)) {
      const tokens = site.tokens.map((t) => t.token);
      const base = tokens.find((t) => index.componentForClass(t));
      if (!base) continue;
      bases.add(base);
      for (const t of site.tokens) {
        if (matcher.usageKind(t.token, base) !== undefined) {
          usages.push({ base, tokens, token: t.token });
        }
      }
    }
    return { bases: [...bases], diagnostics: checkClassUsage(usages, index, cfg.value.severities) };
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
    :bases="usage.bases"
    :diagnostics="usage.diagnostics"
    @select="loadPreset"
  >
    <PlaygroundCssOutput
      :entries="model.entries"
      :assigned-values="assignedValues"
      :diagnostics="model.diagnostics"
      :error="model.error"
    />
  </PlaygroundLayout>
</template>

<style scoped src="./styles/playground.css"></style>
