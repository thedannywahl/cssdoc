import { type ParseError, parse as parseJsonc, printParseErrorCode } from "jsonc-parser";
import { computed, ref } from "vue";
import type { ComputedRef, Ref } from "vue";

import type { Preset } from "./playground-presets.ts";

/** Reactive editor values and resolved configuration. */
interface PlaygroundInputs<S, N> {
  active: Ref<string>;
  css: Ref<string>;
  html: Ref<string>;
  config: Ref<string>;
  loadPreset: (key: string) => void;
  cfg: ComputedRef<{
    convention: never;
    severities: S;
    naming: N;
    structureIgnore: string[];
    error: string | undefined;
  }>;
}

/** Manages the editable preset and parses its release-specific configuration. */
export function usePlaygroundInputs<S, N>(
  presets: () => Record<string, Preset>,
  resolveRuleSeverities: (rules?: Record<string, "off" | "warn" | "error">) => S,
  resolveNaming: (naming?: { component?: string; part?: string }) => N,
  historical = false,
): PlaygroundInputs<S, N> {
  const firstPreset = Object.entries(presets()).at(0);
  if (firstPreset === undefined) throw new Error("The playground requires at least one preset.");
  const active = ref(firstPreset[0]);
  const css = ref(firstPreset[1].css);
  const html = ref(firstPreset[1].html);
  const config = ref(firstPreset[1].config);
  const loadPreset = (key: string): void => {
    const preset = presets()[key];
    active.value = key;
    css.value = preset.css;
    html.value = preset.html;
    config.value = preset.config;
  };
  const cfg = computed(() => {
    const errors: ParseError[] = [];
    // Keep the permissive config behavior of the original playgrounds.
    // oxlint-disable typescript/no-unsafe-type-assertion
    const raw = parseJsonc(config.value, errors, { allowTrailingComma: true }) as
      | {
          modifierConvention?: unknown;
          rules?: Record<string, "off" | "warn" | "error">;
          naming?: { component?: string; part?: string };
          structureIgnore?: string[];
          ruleOptions?: { structureIgnore?: string[] | null } | null;
        }
      | undefined;
    // oxlint-enable typescript/no-unsafe-type-assertion
    if (errors.length > 0 || raw === undefined) {
      const first = errors.at(0);
      return {
        // oxlint-disable typescript/no-unsafe-type-assertion
        convention: undefined as never,
        // oxlint-enable typescript/no-unsafe-type-assertion
        severities: resolveRuleSeverities(),
        naming: resolveNaming(),
        structureIgnore: [] as string[],
        error:
          first === undefined
            ? "empty or unparseable config"
            : `${printParseErrorCode(first.error)} at offset ${first.offset}`,
      };
    }
    return {
      // The release parser validates its own convention; don't reinterpret the configuration here.
      // oxlint-disable typescript/no-unsafe-type-assertion
      convention: raw.modifierConvention as never,
      // oxlint-enable typescript/no-unsafe-type-assertion
      severities: resolveRuleSeverities(raw.rules),
      naming: resolveNaming(raw.naming),
      structureIgnore: historical
        ? (raw.structureIgnore ?? [])
        : (raw.ruleOptions?.structureIgnore ?? []),
      error: undefined as string | undefined,
    };
  });
  return { active, css, html, config, loadPreset, cfg };
}
