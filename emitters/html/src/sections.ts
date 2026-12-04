import type { CssDocEntry } from "@cssdoc/core";
import { remarkSectionTitle, type ReferenceRenderContext, type SectionKey } from "@cssdoc/index";

import { escapeHtml } from "./document.ts";
import { renderLinkedProse, renderProse } from "./prose.ts";

/** Titles of the built-in HTML sections. */
export type HtmlSectionTitle =
  | "Annotations"
  | "Modifiers"
  | "Parts"
  | "Shadow parts"
  | "Pseudo-elements"
  | "States"
  | "Slots"
  | "Structure"
  | "Examples"
  | "Custom properties"
  | "Tokens consumed"
  | "Functions"
  | "Animations"
  | "Cascade layers"
  | "Conditions"
  | "CSS scopes";

const HTML_SECTION_KEYS: Record<HtmlSectionTitle, SectionKey> = {
  Annotations: "annotations",
  Modifiers: "modifiers",
  Parts: "parts",
  "Shadow parts": "shadowParts",
  "Pseudo-elements": "pseudoElements",
  States: "states",
  Slots: "slots",
  Structure: "structure",
  Examples: "examples",
  "Custom properties": "cssProperties",
  "Tokens consumed": "tokensConsumed",
  Functions: "functions",
  Animations: "animations",
  "Cascade layers": "layers",
  Conditions: "conditions",
  "CSS scopes": "scopes",
};

/** Returns the shared ordering key for an HTML section. */
export function htmlSectionKey(title: HtmlSectionTitle): SectionKey {
  return HTML_SECTION_KEYS[title];
}

/** Groups rendered remarks without duplicating modifier-targeted guidance. */
function collectRemarks(
  entry: CssDocEntry,
  targetedSpans: ReadonlySet<string>,
  references: ReferenceRenderContext,
): Map<string | undefined, string[]> {
  const grouped = new Map<string | undefined, string[]>();
  for (const body of entry.prose ?? []) {
    if (
      body.tag !== "remarks" ||
      body.enabled === false ||
      targetedSpans.has(`${body.span.start}:${body.span.end}`)
    ) {
      continue;
    }
    const bodies = grouped.get(body.remarkKind) ?? [];
    bodies.push(renderLinkedProse(body, false, references));
    grouped.set(body.remarkKind, bodies);
  }
  return grouped;
}

/** Adds general remarks on entries constructed without retained prose bodies. */
function addModelRemarks(entry: CssDocEntry, grouped: Map<string | undefined, string[]>): void {
  if (!entry.remarks || entry.prose?.some((body) => body.field === "remarks")) return;
  const bodies = grouped.get(undefined) ?? [];
  bodies.push(renderProse(entry.remarks));
  grouped.set(undefined, bodies);
}

/** Adds remark-kind sections and returns their dynamic keys. */
export function remarksSections(
  entry: CssDocEntry,
  targetedSpans: ReadonlySet<string>,
  references: ReferenceRenderContext,
  sections: Map<SectionKey, string>,
): Array<`remarks:${string}`> {
  const dynamic: Array<`remarks:${string}`> = [];
  const grouped = collectRemarks(entry, targetedSpans, references);
  addModelRemarks(entry, grouped);
  for (const [kind, bodies] of grouped) {
    const key = kind === undefined ? "remarks" : (`remarks:${kind}` as const);
    sections.set(key, `<h2>${escapeHtml(remarkSectionTitle(kind))}</h2>\n${bodies.join("\n")}`);
    if (kind !== undefined) dynamic.push(`remarks:${kind}`);
  }
  return dynamic;
}
