import {
  safeProseUrl,
  type CssDocEntry,
  type CssDocProseLink,
  type CssRelated,
} from "@cssdoc/core";
import {
  customBlockDisplay,
  canonicalSectionKey,
  remarkSectionTitle,
  renderReference,
  type ReferenceRenderContext,
  type SectionKey,
} from "@cssdoc/index";

import { escapeHtml } from "./document.ts";
import { renderLinkedProse, renderProse } from "./prose.ts";

/** Renders an optional value in an escaped code element. */
export const code = (text: string | undefined): string =>
  text ? `<code>${escapeHtml(text)}</code>` : "—";

/** Renders a table from headers and preformatted cell content. */
export function table(headers: string[], rows: string[][], caption?: string): string {
  if (rows.length === 0) return "";
  const head = `<tr>${headers.map((h) => `<th scope="col">${escapeHtml(h)}</th>`).join("")}</tr>`;
  const body = rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("\n");
  const isWide = headers.length >= 3;
  const accessibleCaption = caption ?? `Table columns: ${headers.join(", ")}`;
  const attributes = isWide
    ? ` role="region" tabindex="0" aria-label="Scrollable table: ${escapeHtml(accessibleCaption)}"`
    : "";
  const tableCaption = `<caption class="cssdoc-sr-only">${escapeHtml(accessibleCaption)}</caption>`;
  const wideClass = isWide ? " cssdoc-table-scroll-wide" : "";
  return `<div class="cssdoc-table-scroll${wideClass}"${attributes}><table class="cssdoc-table">${tableCaption}${head}\n${body}</table></div>`;
}

/** Renders condition and scope tables. */
export function htmlConditionSections(
  entry: CssDocEntry,
  section: (title: HtmlSectionTitle, html: string) => void,
  description: (text: string | undefined, origin?: CssDocEntry["inheritedFrom"]) => string,
): void {
  section(
    "Conditions",
    table(
      ["Type", "Query", "Description"],
      entry.conditions.map((c) => [
        escapeHtml(c.type),
        code(c.containerName ? `${c.containerName} ${c.query}` : c.query),
        description(c.description, c.inheritedDescription) || "—",
      ]),
    ),
  );
  section(
    "CSS scopes",
    table(
      ["Prelude", "Description"],
      entry.scopes.map((scope) => [
        code(scope.prelude || "—"),
        description(scope.description, scope.inheritedDescription) || "—",
      ]),
    ),
  );
}

/** Titles of the built-in HTML sections. */
export type HtmlSectionTitle =
  | "Annotations"
  | "Custom blocks"
  | "Modifiers"
  | "Parts"
  | "Shadow parts"
  | "Pseudo-elements"
  | "States"
  | "Slots"
  | "Structure"
  | "Subcomponents"
  | "Examples"
  | "Custom properties"
  | "Tokens consumed"
  | "Functions"
  | "Animations"
  | "Cascade layers"
  | "Conditions"
  | "CSS scopes"
  | "Related";

/** Resolves a related record with the scope that authored it. */
export type RelatedResolver = (
  entry: CssDocEntry,
  related: CssRelated,
  index: number,
) => CssDocProseLink | undefined;

/** A built-in record section before its heading is serialized. */
export interface HtmlRenderedSection {
  readonly title: string;
  readonly content: string;
}

/** Maps HTML section titles to shared ordering keys. */
const HTML_SECTION_KEYS: Record<HtmlSectionTitle, SectionKey> = {
  Annotations: "annotations",
  "Custom blocks": "customBlocks",
  Modifiers: "modifiers",
  Parts: "parts",
  "Shadow parts": "shadowParts",
  "Pseudo-elements": "pseudoElements",
  States: "states",
  Slots: "slots",
  Structure: "structure",
  Subcomponents: "subcomponents",
  Examples: "examples",
  "Custom properties": "cssProperties",
  "Tokens consumed": "tokensConsumed",
  Functions: "functions",
  Animations: "animations",
  "Cascade layers": "layers",
  Conditions: "conditions",
  "CSS scopes": "scopes",
  Related: "related",
};

/** Renders generic projected custom-block data as an accessible table. */
export function htmlCustomBlocks(
  entry: CssDocEntry,
  description: (text: string | undefined) => string,
): string {
  return table(
    ["Tag", "State", "Value", "Description"],
    customBlockDisplay(entry).map((row) => [
      escapeHtml(row.tag),
      escapeHtml(row.state),
      row.value === undefined ? "—" : escapeHtml(row.value),
      description(row.prose) || "—",
    ]),
  );
}

/** Returns the shared ordering key for an HTML section. */
function htmlSectionKey(title: HtmlSectionTitle): SectionKey {
  return HTML_SECTION_KEYS[title];
}

/** Returns the HTML heading for a canonical built-in section key. */
export function htmlSectionTitle(key: SectionKey): string {
  const canonical = canonicalSectionKey(key);
  if (canonical === "remarks") return remarkSectionTitle(undefined);
  if (canonical.startsWith("remarks:")) {
    return remarkSectionTitle(canonical.slice("remarks:".length));
  }
  const match = Object.entries(HTML_SECTION_KEYS).find(
    ([, sectionKey]) => canonicalSectionKey(sectionKey) === canonical,
  );
  if (!match) throw new TypeError(`Unsupported HTML section key "${key}".`);
  return match[0];
}

/** Returns a stable, CSS-selector-safe anchor derived from a canonical section key. */
export function sectionAnchorId(key: SectionKey | `custom:${string}`): string {
  const encoded = Array.from(key, (character) => {
    const codePoint = character.codePointAt(0) ?? 0;
    const alphaNumeric =
      (codePoint >= 0x30 && codePoint <= 0x39) ||
      (codePoint >= 0x41 && codePoint <= 0x5a) ||
      (codePoint >= 0x61 && codePoint <= 0x7a);
    return alphaNumeric || codePoint === 0x2d ? character : `_u${codePoint.toString(16)}_`;
  }).join("");
  return `cssdoc-section-${encoded}`;
}

/** Adds nonempty HTML sections by their shared ordering key. */
export function pageSection(
  sections: Map<SectionKey, HtmlRenderedSection>,
): (title: HtmlSectionTitle, html: string) => void {
  return (title, html) => {
    const key = htmlSectionKey(title);
    if (html) {
      sections.set(key, { title, content: html });
    }
  };
}

/** Adds a safe link back to the index when one is available. */
export function pageIndexLink(indexHref: string | undefined): string[] {
  if (!indexHref) return [];
  const link = safeProseUrl(indexHref)
    ? `<a href="${escapeHtml(indexHref)}">← Index</a>`
    : "← Index";
  return [`<nav class="cssdoc-index-link" aria-label="Page navigation">${link}</nav>`];
}

/** Renders optional since and group metadata. */
export function pageMeta(entry: CssDocEntry): string[] {
  const meta = [
    entry.since && `<strong>Since:</strong> ${escapeHtml(entry.since)}`,
    entry.group && `<strong>Group:</strong> ${escapeHtml(entry.group)}`,
  ].filter(Boolean);
  return meta.length > 0 ? [`<p class="cssdoc-meta">${meta.join(" · ")}</p>`] : [];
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
  sections: Map<SectionKey, HtmlRenderedSection>,
): Array<`remarks:${string}`> {
  const dynamic: Array<`remarks:${string}`> = [];
  const grouped = collectRemarks(entry, targetedSpans, references);
  addModelRemarks(entry, grouped);
  for (const [kind, bodies] of grouped) {
    const key = kind === undefined ? "remarks" : (`remarks:${kind}` as const);
    sections.set(key, { title: remarkSectionTitle(kind), content: bodies.join("\n") });
    if (kind !== undefined) dynamic.push(`remarks:${kind}`);
  }
  return dynamic;
}

/** Renders visible related records using their original reference scope. */
export function relatedSection(
  entry: CssDocEntry,
  references: ReferenceRenderContext,
  resolveRelated: RelatedResolver | undefined,
  description: (text: string) => string,
): string {
  const rows = entry.related.map((related, index) => {
    const reference = resolveRelated?.(entry, related, index);
    const result = reference ? renderReference(reference, references) : undefined;
    const label = escapeHtml(result?.label ?? related.name);
    const name = result?.href ? `<a href="${escapeHtml(result.href)}">${label}</a>` : label;
    const detail = related.description ? ` — ${description(related.description)}` : "";
    return `<li>${name}${detail}</li>`;
  });
  const contexts = entry.selectorContexts?.map(
    ({ target }) => `<li>${escapeHtml(target.name)}</li>`,
  );
  return [
    rows.length > 0 ? `<ul>${rows.join("")}</ul>` : "",
    contexts?.length ? `<h3>Selector contexts</h3>\n<ul>${contexts.join("")}</ul>` : "",
  ]
    .filter(Boolean)
    .join("\n");
}
