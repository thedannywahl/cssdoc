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

// The JSON schema that powers cssdoc.json completion/validation — shown read-only beside the config.
import schemaJson from "../../../packages/config/cssdoc.schema.json?raw";
import CodeEditor from "./CodeEditor.vue";
import PlaygroundEntry from "./PlaygroundEntry.vue";
import { presets } from "./presets.ts";

const active = ref("bem");
const css = ref(presets.bem.css);
const html = ref(presets.bem.html);
const config = ref(presets.bem.config);

// The preset switcher swaps the whole example — CSS, HTML, and cssdoc.json — to a valid bundle for
// that convention. The editable cssdoc.json then drives parsing/linting from there.
const loadPreset = (key: string): void => {
  const p = presets[key];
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
    <!-- 1 — preset switcher -->
    <div class="pg__presets" role="group" aria-label="Convention preset">
      <button
        v-for="(p, key) in presets"
        :key="key"
        type="button"
        class="pg__preset"
        :class="{ 'is-active': active === key }"
        @click="loadPreset(key)"
      >
        {{ p.label }}
      </button>
    </div>

    <!-- 2 — cssdoc.jsonc (editable) | cssdoc.schema.json (read-only) -->
    <h2 class="pg__label">cssdoc.jsonc</h2>
    <div class="pg__row pg__row--config">
      <div class="pg__cell">
        <CodeEditor v-model="config" lang="json" />
        <p v-if="cfg.error" class="pg__error">⚠ Invalid JSON — {{ cfg.error }}</p>
      </div>
      <div class="pg__cell">
        <CodeEditor :model-value="schemaJson" lang="json" readonly />
      </div>
    </div>

    <!-- 3 — component CSS | resolved + lint -->
    <h2 class="pg__label">tabs.css</h2>
    <div class="pg__row">
      <div class="pg__cell">
        <CodeEditor v-model="css" lang="css" />
      </div>
      <div class="pg__cell pg__resolved">
        <p v-if="model.error" class="pg__error">⚠ {{ model.error }}</p>
        <PlaygroundEntry
          v-for="entry in model.entries"
          :key="entry.name"
          :entry="entry"
          :assigned-values="assignedValues"
        />
        <div class="pg__findings">
          <p v-if="!model.diagnostics.length && !model.error" class="pg__ok">✓ No lint issues</p>
          <p
            v-for="(d, i) in model.diagnostics"
            :key="i"
            class="pg__diag"
            :class="`pg__diag--${d.severity}`"
          >
            <code>{{ d.rule }}</code> {{ d.message }}
          </p>
        </div>
      </div>
    </div>

    <!-- 4 — component HTML | resolved + lint -->

    <h2 class="pg__label">tabs.html</h2>
    <div class="pg__row">
      <div class="pg__cell">
        <CodeEditor v-model="html" lang="html" />
      </div>
      <div class="pg__cell pg__resolved">
        <p class="pg__meta" v-if="usage.bases.length">
          References <code v-for="b in usage.bases" :key="b">.{{ b }}</code>
        </p>
        <div class="pg__findings">
          <p v-if="!usage.diagnostics.length" class="pg__ok">✓ No usage findings</p>
          <p
            v-for="(d, i) in usage.diagnostics"
            :key="i"
            class="pg__diag"
            :class="`pg__diag--${d.severity}`"
          >
            <code>{{ d.rule }}</code><br />{{ d.message }}
          </p>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped src="./playground.css"></style>
