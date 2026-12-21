/**
 * `@cssdoc/llms` — render the `@cssdoc/core` model to an `llms.txt`-style digest: a flat, deterministic,
 * token-efficient Markdown summary of every documented component's surface, sized for dropping into an
 * LLM's context window. One compact block per record; empty facets are omitted.
 *
 * @module \@cssdoc/llms
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

import {
  type CssDocConfiguration,
  type CssDocEntry,
  type CssDocProseLink,
  type CssModifier,
  documentedModifierFamily,
  literalMarkdownText,
  stateSelector,
} from "@cssdoc/core";
import {
  markdownAutolinkRanges,
  markdownCodeRanges,
  sanitizeMarkdownLinks,
} from "@cssdoc/core/prose";
import { type ModelInput, resolveProjectModelInput } from "@cssdoc/embedded";
import {
  customBlockDisplay,
  entriesForProject,
  formatModifierRelationship,
  formatPartModifierLabel,
  partModifierRemarks,
  formatPartSurfaceRows,
  linkedProseBody,
  mapProseReferences,
  markdownReference,
  projectRenderSnapshot,
  resolveTargetedModifierRemarks,
  type PublicProseContext,
  type ReferenceLookup,
  type ReferenceRenderContext,
  type ResolvedProject,
  type TargetedModifierRemark,
} from "@cssdoc/index";
import { WHITESPACE_RUN } from "@cssdoc/regex";

export type { ModelInput } from "@cssdoc/embedded";

/** Content, visibility, and link options for the compact digest.
 * Source-aware lookup is required for prose inherited from outside a closed snapshot. These
 * presentation options do not change CSS facts or make the digest a lossless model export.
 */
export interface RenderLlmsOptions {
  /** The H1 title (default `"CSS components"`). */
  title?: string;
  /** A one-line summary rendered as a blockquote under the title. */
  intro?: string;
  /** Include records marked `{@private}`; defaults to false. */
  includeInternal?: boolean;
  /** Include private authoring content without public projection. */
  includePrivate?: boolean;
  /** Resolve private-link visibility in the original prose source. */
  lookupFor?: (context: PublicProseContext) => ReferenceLookup;
  /** Active inline-tag vocabulary. */
  configuration?: CssDocConfiguration;
  /** Prefix for linked record pages; defaults to `./`. */
  baseHref?: string;
  /** Explicit portable output slugs keyed by record reference. */
  destinations?: Readonly<Record<string, string>>;
}

/** Reuses the shared pattern for collapsing whitespace in digest prose. */
const WHITESPACE = new RegExp(WHITESPACE_RUN, "gu");
/** Removes whitespace immediately before a closing modifier-tag parenthesis. */
const SPACE_BEFORE_CLOSE = /(?<!\s)\s+\)/u;
/** Collapses prose and escapes HTML and interpolation outside Markdown code. */
function clean(text: string | undefined): string {
  const prose = (text ?? "").replaceAll(WHITESPACE, " ").trim();
  const ranges = [...markdownCodeRanges(prose), ...markdownAutolinkRanges(prose)].toSorted(
    (a, b) => a.start - b.start,
  );
  let result = "";
  let cursor = 0;
  for (const range of ranges) {
    result += escapeProse(prose.slice(cursor, range.start)) + prose.slice(range.start, range.end);
    cursor = range.end;
  }
  return result + escapeProse(prose.slice(cursor));
}

/** Escapes authored markup outside code spans. */
function escapeProse(text: string): string {
  return text.replaceAll("<", "&lt;").replaceAll("{{", "&#123;&#123;");
}
/** Formats a deprecated or alias modifier marker and its optional explanation. */
function modifierTag(
  label: string,
  relationship: { canonical?: string; target?: string; note?: string },
  targeted: readonly TargetedModifierRemark[],
  kind: "deprecation" | "alias",
  description: (text: string | undefined) => string,
  references: ReferenceRenderContext,
): string {
  const via = formatModifierRelationship(
    relationship,
    (name) => name,
    (selector) => `→ \`${selector}\``,
    description,
  );
  const details = [
    via,
    ...targeted
      .filter((remark) => remark.kind === kind)
      .map((remark) => digestBody(remark, references)),
  ].filter(Boolean);
  return `${label}${details.length > 0 ? ` ${details.join("; ")}` : ""}`;
}

/** Collects deprecation and alias markers for a modifier. */
function modifierTags(
  m: CssModifier,
  targeted: readonly TargetedModifierRemark[],
  description: (text: string | undefined) => string,
  references: ReferenceRenderContext,
): string[] {
  const tags: string[] = [];
  if (m.deprecated) {
    tags.push(
      modifierTag("deprecated", m.deprecated, targeted, "deprecation", description, references),
    );
  }
  if (m.alias) {
    tags.push(modifierTag("alias", m.alias, targeted, "alias", description, references));
  }
  return tags;
}

/** Appends interaction, description, family, and affect details to one modifier. */
function appendModifierDetails(
  tags: string[],
  m: CssModifier,
  siblings: readonly CssModifier[],
  partLabel: string | undefined,
  description: (text: string | undefined) => string,
): void {
  if (partLabel && m.interaction) tags.push("interaction");
  if (m.description) tags.push(description(m.description));
  const family = documentedModifierFamily(m, siblings);
  if (family) tags.push(`family: \`${family.selector ?? family.name}\``);
  if (m.affects?.length) {
    tags.push(
      ...m.affects.map(
        (effect) =>
          `affects \`${effect.target}\`${effect.description ? ` — ${description(effect.description)}` : ""}`,
      ),
    );
  }
}

/** Renders one modifier and its optional relationship or description. */
function modifier(
  m: CssModifier,
  siblings: readonly CssModifier[],
  targeted: readonly TargetedModifierRemark[],
  description: (text: string | undefined) => string,
  references: ReferenceRenderContext,
  partLabel?: string,
): string {
  const label = partLabel ?? (m.selector ? `\`${m.name}\` (\`${m.selector}\`)` : `\`${m.name}\``);
  const tags = modifierTags(m, targeted, description, references);
  appendModifierDetails(tags, m, siblings, partLabel, description);
  if (tags.length > 0) {
    return `${label} (${tags.join("; ")})`.replace(SPACE_BEFORE_CLOSE, ")");
  }
  return label;
}

/** Renders a part's documentation name and its CSS selector, when explicit. */
function part(
  p: CssDocEntry["parts"][number],
  description: (text: string | undefined) => string,
): string {
  const label = p.selector ? `\`${p.name}\` (\`${p.selector}\`)` : `\`.${p.name}\``;
  const details = description(p.description);
  return details ? `${label} (${details})` : label;
}

/**
 * Render an `llms.txt`-style Markdown digest. Records are sorted by name, empty facets are omitted,
 * and internal records are excluded by default.
 *
 * @param entries - Records or a resolved project to summarize.
 * @param options - Header text and visibility options.
 * @returns The Markdown digest with a trailing newline.
 */
export function renderLlms(
  entries: readonly CssDocEntry[] | ResolvedProject,
  options: RenderLlmsOptions = {},
): string {
  const projected = projectDigestEntries(entries, options);
  const lines: string[] = [`# ${clean(options.title ?? "CSS components")}`, ""];
  if (options.intro) lines.push(`> ${clean(options.intro)}`, "");

  const sorted = projected
    .filter((entry) => options.includeInternal || entry.visibility !== "internal")
    .toSorted((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  const references = {
    baseHref: options.baseHref ?? "./",
    extension: ".md",
    destinations: options.destinations,
    providers: "workspace" in entries ? entries.providers : undefined,
  };
  for (const entry of sorted) {
    renderDigestEntry(entry, lines, options.includePrivate === true, references);
  }
  return sanitizeMarkdownLinks(`${lines.join("\n").trimEnd()}\n`);
}

/** Projects the digest input in its original project context. */
function projectDigestEntries(
  entries: readonly CssDocEntry[] | ResolvedProject,
  options: RenderLlmsOptions,
): readonly CssDocEntry[] {
  const project = "workspace" in entries ? entries : undefined;
  if (project && (options.lookupFor !== undefined || options.configuration !== undefined)) {
    throw new TypeError("Pass either a project or a separate lookup and configuration, not both.");
  }
  const input = "workspace" in entries ? entriesForProject(entries) : entries;
  return projectRenderSnapshot(input, {
    includePrivate: options.includePrivate,
    includeInternal: options.includeInternal,
    ...(project
      ? { lookupFor: project.lookupFor, configuration: project.configuration }
      : { lookupFor: options.lookupFor, configuration: options.configuration }),
    literalText: (text) => literalMarkdownText(text),
  });
}

/** Appends one record's non-empty facets to the digest. */
function renderDigestEntry(
  e: CssDocEntry,
  lines: string[],
  includePrivate: boolean,
  references: ReferenceRenderContext,
): void {
  const kind = e.kind === "component" ? "" : ` (${e.kind})`;
  const stage = e.releaseStage ? ` [${e.releaseStage}]` : "";
  const visibility = e.visibility === "internal" ? " [internal]" : "";
  lines.push(
    `## ${clean(e.name)}${kind}${stage}${visibility}${e.className ? ` — \`${e.className}\`` : ""}`,
  );
  if (e.summary) lines.push(digestSummary(e, references));
  if (e.deprecated !== undefined) {
    lines.push(
      e.deprecated ? `Deprecated: ${digestDescription(e, e.deprecated, references)}` : "Deprecated",
    );
  }
  const targeted = resolveTargetedModifierRemarks(e, { includePrivate }).byModifier;
  appendDigestFacets(e, lines, targeted, references);
}

/** Keeps structured summary references intact while compacting digest prose. */
function digestSummary(entry: CssDocEntry, references: ReferenceRenderContext): string {
  const body = entry.prose?.find((item) => item.field === "summary");
  if (!body?.links?.length) return clean(entry.summary);
  return clean(
    mapProseReferences(
      body.text,
      body.links,
      (text) => text,
      (link) => markdownReference(link, references),
    ),
  );
}

/** Renders links when the model field's matching source bodies agree. */
function digestDescription(
  entry: CssDocEntry,
  text: string | undefined,
  references: ReferenceRenderContext,
): string {
  const body = linkedProseBody(entry, text);
  if (!body?.links) return clean(text);
  return digestBody(body, references);
}

/** Renders links from the source body selected for a digest facet. */
function digestBody(
  body: { text: string; links?: readonly CssDocProseLink[] },
  references: ReferenceRenderContext,
): string {
  return clean(
    mapProseReferences(
      body.text,
      body.links ?? [],
      (fragment) => fragment,
      (link) => markdownReference(link, references),
    ),
  );
}

/** Appends all populated facets for one record. */
function appendDigestFacets(
  e: CssDocEntry,
  lines: string[],
  targeted: ReadonlyMap<string, readonly TargetedModifierRemark[]>,
  references: ReferenceRenderContext,
): void {
  appendDigestCommonFacets(e, lines, targeted, references);
  appendDigestCssFacets(e, lines, references);
  appendDigestFacet(
    lines,
    "Custom blocks",
    customBlockDisplay(e).map((row) =>
      [
        literalMarkdownText(row.tag),
        `(${row.state})`,
        row.value === undefined ? "" : literalMarkdownText(row.value),
        row.prose ? `— ${digestDescription(e, row.prose, references)}` : "",
      ]
        .filter(Boolean)
        .join(" "),
    ),
  );
  appendDigestFacet(
    lines,
    "Selector contexts",
    e.selectorContexts?.map(({ target }) => literalMarkdownText(target.name)) ?? [],
  );
  lines.push("");
}

/** Appends modifier, annotation, reference, and component-member facets. */
function appendDigestCommonFacets(
  e: CssDocEntry,
  lines: string[],
  targeted: ReadonlyMap<string, readonly TargetedModifierRemark[]>,
  references: ReferenceRenderContext,
): void {
  const description = (text: string | undefined) => digestDescription(e, text, references);
  const annotations = e.annotations ?? [];
  const refs = e.refs ?? [];
  appendDigestFacet(lines, "Modifiers", [
    ...e.modifiers.map((item) =>
      modifier(item, e.modifiers, targeted.get(item.name) ?? [], description, references),
    ),
    ...e.parts.flatMap((owner) =>
      (owner.modifiers ?? []).map((item) =>
        modifier(
          item,
          owner.modifiers ?? [],
          partModifierRemarks(targeted, owner, item),
          description,
          references,
          formatPartModifierLabel(owner, item, (text) => `\`${text}\``),
        ),
      ),
    ),
  ]);
  appendDigestFacet(
    lines,
    "Annotations",
    annotations.map((a) => `\`${a.ref}\`${clean(a.text) ? ` (${clean(a.text)})` : ""}`),
  );
  appendDigestFacet(
    lines,
    "Refs",
    refs.map((r) => `\`${typeof r === "object" ? r.ref : r}\``),
  );
  appendDigestFacet(
    lines,
    "Parts",
    e.parts.map((item) => part(item, description)),
  );
  appendDigestFacet(
    lines,
    "Shadow parts",
    e.shadowParts.map((p) =>
      description(p.description)
        ? `\`::part(${p.name})\` (${description(p.description)})`
        : `\`::part(${p.name})\``,
    ),
  );
  appendDigestFacet(lines, "Pseudo-elements", [
    ...e.pseudoElements.map((p) =>
      description(p.description)
        ? `\`::${p.name}\` (${description(p.description)})`
        : `\`::${p.name}\``,
    ),
    ...digestPartSurfaces(e, "pseudo", description),
  ]);
  appendDigestStatesAndSlots(e, lines, description);
}

/** Appends state and slot facets. */
function appendDigestStatesAndSlots(
  e: CssDocEntry,
  lines: string[],
  description: (text: string | undefined) => string,
): void {
  appendDigestFacet(lines, "States", [
    ...e.states.map((s) => `\`${stateSelector(s)}\``),
    ...digestPartSurfaces(e, "state", description),
  ]);
  appendDigestFacet(
    lines,
    "Slots",
    e.slots.map((s) => `\`${s.name || "(default)"}\``),
  );
}

/** Formats part-owned surface labels and their public prose for the digest. */
function digestPartSurfaces(
  entry: CssDocEntry,
  kind: "pseudo" | "state",
  description: (text: string | undefined) => string,
): string[] {
  return formatPartSurfaceRows(entry.parts, (text) => `\`${text}\``, description, kind).map(
    ([label, prose]) => (prose ? `${label} (${prose})` : label),
  );
}

/** Appends custom-property, function, layer, and accessibility facets. */
function appendDigestCssFacets(
  e: CssDocEntry,
  lines: string[],
  references: ReferenceRenderContext,
): void {
  appendDigestFacet(
    lines,
    "Custom properties",
    e.cssPropertiesDeclared.map((p) => {
      const description = digestDescription(e, p.description, references);
      return `\`${p.name}\`${p.syntax ? ` ${clean(p.syntax)}` : ""}${description ? ` (${description})` : ""}`;
    }),
  );
  const declaredNames = new Set(e.cssPropertiesDeclared.map((property) => property.name));
  appendDigestFacet(
    lines,
    "Tokens consumed",
    e.cssPropertiesConsumed
      .filter((token) => !declaredNames.has(token.name))
      .map((token) => {
        const description = digestDescription(e, token.description, references);
        return `\`${token.name}\`${description ? ` (${description})` : ""}`;
      }),
  );
  for (const item of e.tokenProse) {
    lines.push(`- Tokens: ${digestDescription(e, item.text, references)}`);
  }
  appendDigestFacet(
    lines,
    "Functions",
    e.functions.map((f) => `\`${f.name}(${f.parameters.join(", ")})\``),
  );
  appendDigestFacet(
    lines,
    "Layers",
    e.layers.map((l) => `\`${l.name}\``),
  );
  for (const body of e.prose ?? []) {
    if (body.tag === "remarks" && body.remarkKind === "a11y" && body.enabled !== false) {
      lines.push(`- Accessibility: ${digestBody(body, references)}`);
    }
  }
}

/** Appends one non-empty labeled facet to the digest. */
function appendDigestFacet(lines: string[], label: string, items: string[]): void {
  if (items.length > 0) lines.push(`- ${label}: ${items.join(", ")}`);
}

/** Options for {@link writeLlms}. */
export interface WriteLlmsOptions extends Omit<ModelInput, "css">, RenderLlmsOptions {
  /** One CSS source; omit when passing a project or entries. */
  css?: string;
  /** Resolved authoring project from `@cssdoc/config`. */
  project?: ResolvedProject;
  /** Output file (default `llms.txt`). */
  outFile?: string;
}

/**
 * Resolve the input model and write its digest to a file, creating parent directories as needed.
 *
 * @param options - Input, header, visibility, and output options.
 * @returns The output path, defaulting to `llms.txt`.
 * @throws If parsing plain CSS or a filesystem operation fails. Embedded-source parsing failures propagate to the caller.
 */
export function writeLlms(options: WriteLlmsOptions): {
  /** Path where the digest was written. */
  outFile: string;
} {
  const digest = renderLlms(resolveProjectModelInput(options), options);
  const outFile = options.outFile ?? "llms.txt";
  mkdirSync(dirname(outFile), { recursive: true });
  writeFileSync(outFile, digest);
  return { outFile };
}
