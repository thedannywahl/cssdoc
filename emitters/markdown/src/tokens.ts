import type { CssDocEntry } from "@cssdoc/core";
import type { ReferenceRenderContext } from "@cssdoc/index";

import { code, table } from "./format.ts";
import { linkedDescription, proseCell } from "./prose.ts";

/** Resolves a consumed custom property to its type and value. */
export type ResolveToken = (name: string) =>
  | {
      /** Token syntax, when known. */
      syntax?: string;
      /** Token value, when known. */
      value?: string;
    }
  | undefined;

/** Renders token type and value columns using the configured resolver. */
function renderResolvedTokens(
  entry: CssDocEntry,
  consumed: CssDocEntry["cssPropertiesConsumed"],
  resolve: ResolveToken,
  lines: string[],
  references: ReferenceRenderContext,
): void {
  const hasDescriptions = consumed.some((token) => token.description);
  const headers = hasDescriptions
    ? ["Token", "Type", "Value", "Description"]
    : ["Token", "Type", "Value"];
  const rows = consumed.map((token) => {
    const info = resolve(token.name);
    const row = [code(token.name), code(info?.syntax), code(info?.value)];
    if (hasDescriptions) {
      row.push(proseCell(entry, token.description, references, token.inheritedDescription ?? null));
    }
    return row;
  });
  lines.push(...table(headers, rows));
}

/** Renders tokens as a list when no resolver is configured. */
function renderTokenBullets(
  entry: CssDocEntry,
  consumed: CssDocEntry["cssPropertiesConsumed"],
  lines: string[],
  references: ReferenceRenderContext,
): void {
  for (const token of consumed) {
    const description = token.description
      ? ` — ${linkedDescription(entry, token.description, references, token.inheritedDescription ?? null)}`
      : "";
    lines.push(`- ${code(token.name)}${description}`);
  }
  lines.push("");
}

/** Renders consumed custom properties not declared by the same record. */
export function tokenSection(
  entry: CssDocEntry,
  resolve: ResolveToken | undefined,
  lines: string[],
  references: ReferenceRenderContext,
): void {
  const declaredNames = new Set(entry.cssPropertiesDeclared.map((p) => p.name));
  const consumed = entry.cssPropertiesConsumed.filter((t) => !declaredNames.has(t.name));
  if (consumed.length === 0 && entry.tokenProse.length === 0) return;
  lines.push("## Tokens consumed", "");
  for (const prose of entry.tokenProse) {
    lines.push(linkedDescription(entry, prose.text, references), "");
  }
  if (consumed.length === 0) return;
  if (resolve) {
    renderResolvedTokens(entry, consumed, resolve, lines, references);
  } else {
    renderTokenBullets(entry, consumed, lines, references);
  }
}
