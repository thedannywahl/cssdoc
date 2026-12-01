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
import { type ParseError, parse as parseJsonc, printParseErrorCode } from "jsonc-parser";
import { computed, ref } from "vue";

import CodeEditor from "./CodeEditor.vue";
import PlaygroundConfigEditor from "./PlaygroundConfigEditor.vue";
import PlaygroundCssOutput from "./PlaygroundCssOutput.vue";
import PlaygroundHtmlOutput from "./PlaygroundHtmlOutput.vue";
import PlaygroundPresetBar from "./PlaygroundPresetBar.vue";
import type { Preset } from "./presets.ts";

const props = defineProps<{
  schemaJson: string;
  presets: Record<string, Preset>;
}>();
const firstPreset = Object.entries(props.presets)[0];
if (!firstPreset) throw new Error("The playground requires at least one preset.");
const active = ref(firstPreset[0]);
const css = ref(firstPreset[1].css);
const html = ref(firstPreset[1].html);
const config = ref(firstPreset[1].config);

// The preset switcher swaps the whole example — CSS, HTML, and cssdoc.json — to a valid bundle for
// that convention. The editable cssdoc.json then drives parsing/linting from there.
const loadPreset = (key: string): void => {
  const p = props.presets[key];
  active.value = key;
  css.value = p.css;
  html.value = p.html;
  config.value = p.config;
};

/** The editable config, parsed the way `@cssdoc/config` parses it: JSON with comments (cssdoc.jsonc). */
const cfg = computed(() => {
  const errors: ParseError[] = [];
  const raw = parseJsonc(config.value, errors, { allowTrailingComma: true }) as
    | {
        modifierConvention?: unknown;
        rules?: Record<string, "off" | "warn" | "error">;
        naming?: { component?: string; part?: string };
        structureIgnore?: string[];
      }
    | undefined;
  if (errors.length > 0 || raw === undefined) {
    const first = errors[0];
    return {
      convention: undefined as never,
      severities: resolveRuleSeverities(),
      naming: resolveNaming(),
      structureIgnore: [] as string[],
      error: first
        ? `${printParseErrorCode(first.error)} at offset ${first.offset}`
        : "empty or unparseable config",
    };
  }
  return {
    convention: raw.modifierConvention as never,
    severities: resolveRuleSeverities(raw.rules),
    naming: resolveNaming(raw.naming),
    structureIgnore: raw.structureIgnore ?? [],
    error: undefined as string | undefined,
  };
});

/** Parse + author-side lint. Malformed CSS surfaces as an error, not a crash. */
const model = computed(() => {
  try {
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
      error: undefined as string | undefined,
    };
  } catch (error) {
    return { entries: [], diagnostics: [], error: (error as Error).message };
  }
});

/** The effective (last) `--x: value` assignment for each custom property, to flag overrides. */
const assignedValues = computed<Record<string, string>>(() => {
  const out: Record<string, string> = {};
  try {
    for (const a of cssValueSites(css.value).assignments) out[a.name] = a.value.trim();
  } catch {
    /* malformed CSS — nothing to resolve */
  }
  return out;
});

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
  <div class="pg">
    <PlaygroundPresetBar :active="active" :presets="presets" @select="loadPreset" />

    <h2 class="pg__label">cssdoc.jsonc</h2>
    <PlaygroundConfigEditor v-model="config" :schema="schemaJson" :error="cfg.error" />

    <h2 class="pg__label">tabs.css</h2>
    <div class="pg__row">
      <div class="pg__cell">
        <CodeEditor v-model="css" lang="css" />
      </div>
      <PlaygroundCssOutput
        :entries="model.entries"
        :assigned-values="assignedValues"
        :diagnostics="model.diagnostics"
        :error="model.error"
      />
    </div>

    <h2 class="pg__label">tabs.html</h2>
    <div class="pg__row">
      <div class="pg__cell">
        <CodeEditor v-model="html" lang="html" />
      </div>
      <PlaygroundHtmlOutput :bases="usage.bases" :diagnostics="usage.diagnostics" />
    </div>
  </div>
</template>

<style scoped src="./playground.css"></style>
