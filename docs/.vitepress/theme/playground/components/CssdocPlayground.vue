<script setup lang="ts">
import { parseCssDocs } from "@cssdoc/core";
import {
  parseCssDocsFromSource,
  projectCssWithInterpolations,
  projectionParser,
  projectionRecordEnds,
  scanClassUsages,
} from "@cssdoc/embedded";
import { createIndex, cssValueSites } from "@cssdoc/index";
import {
  checkClassUsage,
  checkPropertyAssignments,
  lintModel,
  resolveNaming,
  resolveRuleSeverities,
} from "@cssdoc/providers";
import { computed } from "vue";

import { usePlaygroundInputs } from "../model/playground-inputs.ts";
import { assignedValues as readAssignedValues, safeModel } from "../model/playground-model.ts";
import type { Preset } from "../model/presets.ts";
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
const embedded = computed(() => props.presets[active.value]?.source === "embedded");
const source = computed(() => {
  if (!embedded.value) return { css: css.value, options: {} };
  const projection = projectCssWithInterpolations(css.value, { host: "js" });
  return {
    css: projection.css,
    options: {
      parse: projectionParser(css.value, { host: "js" }),
      interpolations: projection.interpolations,
      recordEndOffsets: projectionRecordEnds(projection),
    },
  };
});

/** Parse + author-side lint. Malformed CSS surfaces as an error, not a crash. */
const model = computed(() =>
  safeModel(() => {
    const options = { ...source.value.options, modifierConvention: cfg.value.convention };
    const entries = embedded.value
      ? parseCssDocsFromSource(css.value, { host: "js", modifierConvention: cfg.value.convention })
      : parseCssDocs(source.value.css, options);
    const index = createIndex(source.value.css, options);
    return {
      entries,
      diagnostics: [
        // Model hygiene (missing summaries, drift, @structure references, …).
        ...lintModel(index, cfg.value.severities, cfg.value.naming, cfg.value.structureIgnore),
        // `--x: value` assignments must match their `@property` syntax (e.g. --tabs-gap: #F00).
        ...checkPropertyAssignments(
          cssValueSites(source.value.css, source.value.options).assignments,
          index,
          cfg.value.severities,
        ),
      ],
    };
  }),
);

/** The last written `--x: value` assignment for each custom property, regardless of cascade. */
const assignedValues = computed(() =>
  readAssignedValues(() => cssValueSites(source.value.css, source.value.options).assignments),
);

/** Collects component- and modifier-owned class usages from playground markup. */
function collectPlaygroundUsages(index: ReturnType<typeof createIndex>, markup: string) {
  const { matcher } = index;
  const bases = new Set<string>();
  const usages: Array<{ base?: string; tokens: string[]; token: string }> = [];
  for (const site of scanClassUsages(markup)) {
    const tokens = site.tokens.map((token) => token.token);
    const base = tokens.find((token) => index.componentForClass(token));
    if (!base) continue;
    bases.add(base);
    for (const token of site.tokens) {
      if (matcher.usageKind(token.token, base) !== undefined) {
        usages.push({ base, tokens, token: token.token });
      }
    }
  }
  return { bases: [...bases], usages };
}

/** Consumer-side lint: scan the HTML's class attributes and check them against the component. */
const usage = computed(() => {
  try {
    const index = createIndex(source.value.css, {
      ...source.value.options,
      modifierConvention: cfg.value.convention,
    });
    const { bases, usages } = collectPlaygroundUsages(index, html.value);
    return {
      bases: [...bases],
      diagnostics: checkClassUsage(usages, index, cfg.value.severities),
      error: undefined,
    };
  } catch (error) {
    return {
      bases: [],
      diagnostics: [],
      error: error instanceof Error ? error.message : String(error),
    };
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
    :source="presets[active]?.source"
    :schema-json="schemaJson"
    :config-error="cfg.error"
    :bases="usage.bases"
    :diagnostics="usage.diagnostics"
    :usage-error="usage.error"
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

<style scoped src="../../styles/playground.css"></style>
