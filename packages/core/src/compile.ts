import type { NamedRegExp } from "@cssdoc/regex";
import { parse as parsePostcss } from "postcss";

import { buildCustomMediaDeclarations, type BuildCustomMediaOptions } from "./custom-media.ts";
import type { CaptureNames as LocalCaptureNames } from "./generated/regex-capture-names.ts";
import type { ParseOptions } from "./model.ts";
import { parseCssDocs } from "./parse.ts";
/* oxlint-disable typescript/no-unsafe-type-assertion -- Capture contracts are generated from native sources. */
/** Captures a custom-media profile and its authored query from an at-rule parameter. */
const INLINE_CUSTOM_MEDIA_PARAMS = /^(?<name>--[A-Za-z][\w-]*)[ \t](?<query>.+)$/u as NamedRegExp<
  LocalCaptureNames["compile.INLINE_CUSTOM_MEDIA_PARAMS"]
>;
/* oxlint-enable typescript/no-unsafe-type-assertion */
/** Reads literal values from inline `@custom-media` declarations in the stylesheet. */
function inlineCustomMediaMap(
  css: string,
  parse?: ParseOptions["parse"],
): Map<string, string | boolean> {
  const root = (parse ?? parsePostcss)(css);
  const out = new Map<string, string | boolean>();
  root.walkAtRules("custom-media", (rule) => {
    const match = INLINE_CUSTOM_MEDIA_PARAMS.exec(rule.params.trim());
    if (!match) return;
    const profile = match[1];
    const rawValue = match[2].trim();
    if (!rawValue) return;
    if (rawValue === "true") {
      out.set(profile, true);
      return;
    }
    if (rawValue === "false") {
      out.set(profile, false);
      return;
    }
    out.set(profile, rawValue);
  });
  return out;
}

/** Options for {@link compileCustomMediaDeclarations}. */
export interface CompileCustomMediaOptions extends ParseOptions, BuildCustomMediaOptions {}

/**
 * Parse CSS and compile any `@structure` profile references into `@custom-media` declarations.
 *
 * This is a convenience wrapper over `parseCssDocs(...)` + `buildCustomMediaDeclarations(...)`.
 */
export function compileCustomMediaDeclarations(
  css: string,
  options: CompileCustomMediaOptions = {},
): string {
  const { resolveValue, sort, ...parseOptions } = options;
  const entries = parseCssDocs(css, parseOptions);
  const inlineValues = inlineCustomMediaMap(css, parseOptions.parse);
  return buildCustomMediaDeclarations(entries, {
    sort,
    resolveValue: (profile, refs) => {
      const resolved = resolveValue?.(profile, refs);
      if (resolved !== undefined) return resolved;
      return inlineValues.get(profile);
    },
  });
}
