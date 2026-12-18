import {
  literalMarkdownText,
  selectExampleIndices,
  type CssDocProseLink,
  type ExampleFilter,
  type StructureNode,
} from "@cssdoc/core";
import { sanitizeMarkdownLinks, unescapeInlineOpeners } from "@cssdoc/core/prose";
import { partPseudoSurfaces, partStateSurfaces } from "@cssdoc/core/selectors";
import {
  formatModifierRelationship,
  formatPartModifierLabel,
  formatPartSurfaceRows,
  linkedProseBody,
  mapProseReferences,
  markdownReference,
  projectPublicModel,
  resolveEntryProseLinks,
  resolveTargetedModifierRemarks,
  targetedModifierRemarkSpans,
  type CssDocIndex,
  type PublicProseContext,
  type RecordInfo,
  type ReferenceLookup,
  type ReferenceRenderContext,
} from "@cssdoc/index";
import {
  ASTERISK_CHAR,
  AT_CHAR,
  BRACE_CLOSE_CHAR,
  BRACE_OPEN_CHAR,
  COLON_CHAR,
  COMMENT_END_TEXT,
  DOT_CHAR,
  FORWARD_SLASH_CHAR,
  GREATER_THAN_CHAR,
  LESS_THAN_CHAR,
  MARKDOWN_BACKTICK_FENCE_LINE_PREFIX,
  MARKDOWN_BACKTICK_FENCE_TEXT,
  PAREN_CLOSE_CHAR,
  PAREN_OPEN_CHAR,
} from "@cssdoc/regex";

import {
  HOVER_SECTION_KEYS,
  type Hover,
  type HoverDetail,
  type HoverPresentation,
  type HoverSectionKey,
  type HoverSectionOrder,
  type HoverSections,
} from "../types.ts";
import {
  bold,
  codeSpan,
  codicon,
  dash,
  emptySection,
  escapeHoverHtml,
  escapeHoverProse,
  linkedSyntax,
  plainHoverProse,
} from "./hover-format.ts";

/**
 * Serialize an authored `@structure` tree back to nested CSS for a syntax-highlighted hover block. Leaf
 * selectors are left bare (no `{}`) — VS Code's CSS grammar still colours them, and it reads like the
 * authored `@structure` declaration; only nesting keeps braces. A node's authored prose (`@wrapper`)
 * trails its selector as a CSS comment.
 */
const renderStructureTree = (nodes: StructureNode[], depth = 0): string[] =>
  nodes.flatMap((n) => {
    const pad = "  ".repeat(depth);
    if (n.variants !== undefined) {
      // A nested `@variant` group re-serializes as the same blocks it was authored with.
      return n.variants.flatMap((v) => [
        `${pad}${AT_CHAR}variant${v.name ? ` ${v.name}` : ""} ${BRACE_OPEN_CHAR}`,
        ...renderStructureTree(v.nodes, depth + 1),
        `${pad}${BRACE_CLOSE_CHAR}`,
      ]);
    }
    const note = n.description
      ? ` ${FORWARD_SLASH_CHAR}${ASTERISK_CHAR} ${n.description} ${COMMENT_END_TEXT}`
      : "";
    const colocSuffix = n.colocated
      ? `${COLON_CHAR}is${PAREN_OPEN_CHAR}${n.colocated}${PAREN_CLOSE_CHAR}`
      : "";
    const label = `${n.selector}${colocSuffix}`;
    return n.children.length > 0
      ? [
          `${pad}${label} ${BRACE_OPEN_CHAR}${note}`,
          ...renderStructureTree(n.children, depth + 1),
          `${pad}${BRACE_CLOSE_CHAR}`,
        ]
      : [`${pad}${label}${note}`];
  });

/** Aliases the indexed model entry used to render record hovers. */
export type RecordHoverEntry = RecordInfo["entry"];
/** Describes whether a hover section renders content, an empty marker, or nothing. */
type HoverSectionMode = "content" | "empty" | "skip";

/** Project-aware reference destinations and visibility for record hovers. */
export interface HoverReferenceContext extends ReferenceRenderContext {
  /** Resolve each inherited prose body in its author's original scope. */
  lookupFor?: (context: PublicProseContext) => ReferenceLookup;
  /** Show private project content when viewing an author's own records. */
  view?: "author" | "public";
  /** Select the view of each record when an index contains project and provider records. */
  viewForEntry?: (entry: RecordHoverEntry) => "author" | "public";
}

/** Default Markdown destinations for records in the current workspace. */
export const DEFAULT_HOVER_REFERENCES: HoverReferenceContext = { baseHref: "/", extension: ".md" };

/** Applies the selected record's view to documentation rendering. */
export function referencesForEntry(
  references: HoverReferenceContext,
  entry: RecordHoverEntry | undefined,
): HoverReferenceContext {
  return {
    ...references,
    view: (entry && references.viewForEntry?.(entry)) ?? references.view,
  };
}

/** Selects an authoring or public view before rendering editor documentation. */
export function editorViewEntry(
  original: RecordHoverEntry,
  index: CssDocIndex,
  references: HoverReferenceContext,
): RecordHoverEntry | undefined {
  const view = references.viewForEntry?.(original) ?? references.view;
  const lookupFor =
    references.lookupFor ??
    (() => ({
      workspace: { complete: true, sources: [{ index }] },
      providers: references.providers,
    }));
  return view === "author"
    ? resolveEntryProseLinks(original, lookupFor).entry
    : projectPublicModel([original], {
        lookupFor,
        literalText: (text) => literalMarkdownText(text),
      }).at(0);
}

/** Stores presentation settings and section fragments for a record hover. */
interface RecordHoverContext {
  presentation: HoverPresentation;
  detail: HoverDetail;
  sections?: HoverSections;
  fragments: Partial<Record<HoverSectionKey, string[]>>;
  icon: (name: string) => string;
  warnHtml: (label: string) => string;
  styled: (text: string, kind: "class" | "field" | "variable" | "method") => string;
  selectorFor: (name: string) => string;
  references: HoverReferenceContext;
  author: boolean;
}

/** Creates render helpers and section storage for one hover presentation. */
function recordHoverContext(
  index: CssDocIndex,
  detail: HoverDetail,
  sections: HoverSections | undefined,
  presentation: HoverPresentation,
  references: HoverReferenceContext,
): RecordHoverContext {
  return {
    presentation,
    detail,
    sections,
    fragments: {},
    icon: (name) => (presentation === "vscode" ? `${codicon(name)} ` : ""),
    warnHtml: (label) =>
      presentation === "vscode"
        ? `${LESS_THAN_CHAR}span style="color:var(--vscode-editorWarning-foreground);"${GREATER_THAN_CHAR}${label}${LESS_THAN_CHAR}${FORWARD_SLASH_CHAR}span${GREATER_THAN_CHAR}`
        : bold(label),
    styled: (text, kind) =>
      presentation === "vscode"
        ? `${LESS_THAN_CHAR}code style="color:var(--vscode-symbolIcon-${kind}Foreground);"${GREATER_THAN_CHAR}${escapeHoverHtml(text)}${LESS_THAN_CHAR}${FORWARD_SLASH_CHAR}code${GREATER_THAN_CHAR}`
        : codeSpan(text),
    selectorFor: (name) => index.matcher.selectorFor(name),
    references,
    author: references.view === "author",
  };
}

/** Selects how a hover section behaves for the configured detail level. */
function hoverSectionMode(
  context: RecordHoverContext,
  key: HoverSectionKey,
  has: boolean,
): HoverSectionMode {
  const mode = context.detail === "custom" ? (context.sections?.[key] ?? "auto") : "auto";
  if (mode === "off") return "skip";
  if (has) return "content";
  return mode === "on" ? "empty" : "skip";
}

/** Adds a prose fragment when its hover section is enabled. */
function setHoverProse(
  context: RecordHoverContext,
  key: HoverSectionKey,
  prefix: string,
  text?: string,
): void {
  const mode = hoverSectionMode(context, key, Boolean(text?.trim()));
  if (mode === "skip") return;
  context.fragments[key] = [
    "",
    `${prefix}${mode === "content" && text !== undefined ? escapeHoverProse(text) : emptySection}`,
  ];
}

/** Adds a list fragment when its hover section is enabled. */
function setHoverList(
  context: RecordHoverContext,
  key: HoverSectionKey,
  iconName: string,
  label: string,
  rows: string[],
): void {
  const mode = hoverSectionMode(context, key, rows.length > 0);
  if (mode === "skip") return;
  const icon = context.presentation === "vscode" ? `${codicon(iconName)} ` : "";
  context.fragments[key] = [
    "",
    bold(`${icon}${label}`),
    ...(mode === "content" ? rows : [emptySection]),
  ];
}

/** Formats the record's deprecation notice for the selected presentation. */
function recordHoverDeprecated(
  entry: RecordHoverEntry,
  context: RecordHoverContext,
): string | undefined {
  if (!entry.deprecated) return undefined;
  return `${context.icon("warning")}${context.warnHtml("Deprecated")} — ${escapeHoverProse(entry.deprecated)}`;
}

/** Builds the record heading and its release metadata. */
function recordHoverHeading(
  entry: RecordHoverEntry,
  context: RecordHoverContext,
  heading?: string,
): string[] {
  const head = [
    `${context.icon("symbol-class")}${context.styled(heading ?? entry.className ?? entry.name, "class")}`,
    entry.kind,
  ];
  if (entry.releaseStage) head.push(escapeHoverProse(entry.releaseStage));
  if (entry.since) head.push(`since ${escapeHoverProse(entry.since)}`);
  if (entry.visibility === "internal" && context.author) head.push("Internal");
  return [head.join(" · ")];
}

/** Formats a non-empty count for the hover summary. */
function hoverFacet(label: string, count: number): string | undefined {
  return count > 0 ? `${count} ${label}` : undefined;
}

/** Collects counts for the record's non-empty hover facets. */
function recordHoverFacets(entry: RecordHoverEntry): string[] {
  return [
    hoverFacet(
      "modifiers",
      entry.modifiers.length +
        entry.parts.reduce((count, part) => count + (part.modifiers?.length ?? 0), 0),
    ),
    hoverFacet("parts", entry.parts.length),
    hoverFacet("shadow parts", entry.shadowParts.length),
    hoverFacet(
      "pseudo-elements",
      entry.pseudoElements.length + partPseudoSurfaces(entry.parts).length,
    ),
    hoverFacet("states", entry.states.length + partStateSurfaces(entry.parts).length),
    hoverFacet("custom properties", entry.cssPropertiesDeclared.length),
    hoverFacet("functions", entry.functions.length),
    hoverFacet("conditions", entry.conditions.length),
  ].filter((facet): facet is string => facet !== undefined);
}

/** Applies the effective prose mode to a record-header summary. */
export function recordSummary(
  entry: RecordHoverEntry,
  references: HoverReferenceContext,
): string | undefined {
  if (!entry.summary) return entry.summary;
  const body = entry.prose?.find((item) => item.field === "summary");
  const text = body?.links?.length
    ? hoverLinkedProse(body, references)
    : formatHoverSummary(entry.summary, body?.mode);
  return body?.private && references.view === "author" ? privateHoverLabel(text) : text;
}

/** Applies a summary's prose mode when it has no structured links. */
function formatHoverSummary(text: string, mode: "plain" | "markdown" | undefined): string {
  if (mode === "plain") return plainHoverProse(text);
  if (mode === "markdown") return unescapeInlineOpeners(text, "markdown");
  return text;
}

/** Renders source-mapped references using the hover's destination context. */
function hoverLinkedProse(
  body: { text: string; mode: "plain" | "markdown"; links?: readonly CssDocProseLink[] },
  references: HoverReferenceContext,
): string {
  return mapProseReferences(
    body.text,
    body.links ?? [],
    body.mode === "plain" ? plainHoverProse : (text) => unescapeInlineOpeners(text, "markdown"),
    (link) => markdownReference(link, references),
  );
}

/** Renders a projected member description using its source links and privacy marker. */
export function hoverDescription(
  entry: RecordHoverEntry,
  text: string,
  references: HoverReferenceContext,
): string {
  const body = linkedProseBody(entry, text);
  const rendered = escapeHoverProse(body ? hoverLinkedProse(body, references) : text);
  const isPrivate =
    references.view === "author" &&
    entry.prose?.some((item) => item.text === text && item.private) === true;
  return isPrivate ? privateHoverLabel(rendered) : rendered;
}

/** Builds the compact record hover from its summary and facet counts. */
function compactRecordHover(
  entry: RecordHoverEntry,
  lines: string[],
  deprecatedLine: string | undefined,
  references: ReferenceRenderContext,
): Hover {
  const summary = recordSummary(entry, references);
  if (summary) lines.push("", escapeHoverProse(summary));
  if (deprecatedLine) lines.push("", deprecatedLine);
  const facets = recordHoverFacets(entry);
  if (facets.length > 0) lines.push("", facets.join(" · "));
  return { contents: sanitizeMarkdownLinks(lines.join("\n")) };
}

/** Applies the selected prose mode and links to each public record remark. */
function recordRemarks(
  entry: RecordHoverEntry,
  references: ReferenceRenderContext,
): string | undefined {
  const targeted = resolveTargetedModifierRemarks(entry);
  const spans = targetedModifierRemarkSpans(targeted.byModifier);
  const bodies =
    entry.prose?.filter(
      (item) =>
        item.tag === "remarks" &&
        item.remarkKind !== "see" &&
        item.remarkKind !== "a11y" &&
        !item.private &&
        item.enabled !== false &&
        !spans.has(`${item.span.start}:${item.span.end}`),
    ) ?? [];
  if (bodies.length > 0) {
    return bodies.map((body) => hoverLinkedProse(body, references)).join("\n\n");
  }
  return targeted.omitRecordRemarks || entry.prose?.some((item) => item.tag === "remarks")
    ? undefined
    : entry.remarks;
}

/** Returns the public bodies of one remark kind for its dedicated hover section. */
function hoverRemarkKind(
  entry: RecordHoverEntry,
  kind: string,
  references: HoverReferenceContext,
): string[] {
  return (entry.prose ?? [])
    .filter(
      (body) =>
        body.tag === "remarks" &&
        body.remarkKind === kind &&
        !body.private &&
        body.enabled !== false,
    )
    .map((body) => hoverLinkedProse(body, references));
}

/** Adds summary, deprecation, remarks, and accessibility fragments. */
function addRecordHoverProse(
  entry: RecordHoverEntry,
  context: RecordHoverContext,
  deprecatedLine: string | undefined,
): void {
  setHoverProse(context, "summary", "", recordSummary(entry, context.references));
  const deprecatedMode = hoverSectionMode(context, "deprecated", Boolean(entry.deprecated));
  if (deprecatedMode !== "skip") {
    context.fragments.deprecated = [
      "",
      deprecatedMode === "content"
        ? deprecatedLine!
        : `${context.icon("warning")}${context.warnHtml("Deprecated")}`,
    ];
  }
  setHoverProse(context, "remarks", "", recordRemarks(entry, context.references));
  if (context.author) addPrivateRemarks(entry, context);
  setHoverProse(
    context,
    "accessibility",
    context.icon("accessibility"),
    hoverRemarkKind(entry, "a11y", context.references).join("\n\n"),
  );
}

/** Labels private authoring guidance that won't appear in published output. */
function privateHoverLabel(text: string): string {
  return `**Private, not published** — ${text}`;
}

/** Adds private remarks and to-dos to the author's record card. */
function addPrivateRemarks(entry: RecordHoverEntry, context: RecordHoverContext): void {
  const bodies = entry.prose?.filter((body) => body.tag === "remarks" && body.private) ?? [];
  const annotations = entry.annotations.filter((item) => item.private);
  if (
    hoverSectionMode(context, "remarks", bodies.length > 0 || annotations.length > 0) === "skip"
  ) {
    return;
  }
  const fragments = context.fragments.remarks ?? [];
  for (const body of bodies) {
    fragments.push(
      "",
      privateHoverLabel(escapeHoverProse(hoverLinkedProse(body, context.references))),
    );
  }
  for (const annotation of annotations) {
    fragments.push(
      "",
      privateHoverLabel(
        `${codeSpan(String(annotation.ref))} — ${escapeHoverProse(annotation.text)}`,
      ),
    );
  }
  if (bodies.length > 0 || annotations.length > 0) context.fragments.remarks = fragments;
}

/** Formats one modifier row, including deprecation details. */
function modifierHoverRow(
  modifier: RecordHoverEntry["modifiers"][number],
  entry: RecordHoverEntry,
  context: RecordHoverContext,
  label?: string,
): string {
  const selector = label ?? context.styled(context.selectorFor(modifier.name), "field");
  if (!modifier.deprecated) {
    return `- ${selector}${hoverDescriptionDash(entry, modifier.description, context)}`;
  }
  const replacement = formatModifierRelationship(
    modifier.deprecated,
    (canonical) => context.selectorFor(canonical),
    (target) => ` → ${context.styled(target, "field")}`,
    dash,
  );
  return `- ${selector} — ${context.warnHtml("deprecated")}${replacement}`;
}

/** Formats one custom or native state row. */
function stateHoverRow(
  state: RecordHoverEntry["states"][number],
  entry: RecordHoverEntry,
  context: RecordHoverContext,
): string {
  const name =
    state.kind === "custom"
      ? `${COLON_CHAR}state${PAREN_OPEN_CHAR}${state.name}${PAREN_CLOSE_CHAR}`
      : `${COLON_CHAR}${state.name}`;
  return `- ${context.styled(name, "variable")}${hoverDescriptionDash(entry, state.description, context)}`;
}

/** Formats one custom-property row with its registered initial value. */
function customPropertyHoverRow(
  property: RecordHoverEntry["cssPropertiesDeclared"][number],
  entry: RecordHoverEntry,
  context: RecordHoverContext,
): string {
  const syntax = property.syntax ? `: ${linkedSyntax(property.syntax)}` : "";
  const initialValue =
    property.initialValue === undefined ? "" : ` (initial ${codeSpan(property.initialValue)})`;
  return `- ${context.styled(property.name, "variable")}${syntax}${initialValue}${hoverDescriptionDash(entry, property.description, context)}`;
}

/** Renders a projected member description in a hover list. */
function hoverDescriptionDash(
  entry: RecordHoverEntry,
  description: string | undefined,
  context: RecordHoverContext,
): string {
  return description ? ` — ${hoverDescription(entry, description, context.references)}` : "";
}

/** Adds modifier, part, state, and property lists to the hover. */
function addRecordHoverListsFirst(entry: RecordHoverEntry, context: RecordHoverContext): void {
  setHoverList(context, "modifiers", "symbol-property", "Modifiers", [
    ...entry.modifiers.map((item) => modifierHoverRow(item, entry, context)),
    ...entry.parts.flatMap((part) =>
      (part.modifiers ?? []).map((modifier) =>
        modifierHoverRow(
          modifier,
          entry,
          context,
          formatPartModifierLabel(part, modifier, (text) => context.styled(text, "field")),
        ),
      ),
    ),
  ]);
  setHoverList(
    context,
    "parts",
    "symbol-field",
    "Parts",
    entry.parts.map(
      (item) =>
        `- ${context.styled(`${DOT_CHAR}${item.name}`, "field")}${hoverDescriptionDash(entry, item.description, context)}`,
    ),
  );
  setHoverList(
    context,
    "shadowParts",
    "symbol-namespace",
    "Shadow parts",
    entry.shadowParts.map(
      (item) =>
        `- ${context.styled(`${COLON_CHAR}${COLON_CHAR}part${PAREN_OPEN_CHAR}${item.name}${PAREN_CLOSE_CHAR}`, "field")}${hoverDescriptionDash(entry, item.description, context)}`,
    ),
  );
  setHoverList(context, "pseudoElements", "symbol-misc", "Pseudo-elements", [
    ...entry.pseudoElements.map(
      (item) =>
        `- ${context.styled(`${COLON_CHAR}${COLON_CHAR}${item.name}`, "field")}${hoverDescriptionDash(entry, item.description, context)}`,
    ),
    ...hoverPartSurfaces(entry, context, "pseudo"),
  ]);
  setHoverList(context, "states", "symbol-event", "States", [
    ...entry.states.map((item) => stateHoverRow(item, entry, context)),
    ...hoverPartSurfaces(entry, context, "state"),
  ]);
  setHoverList(
    context,
    "customProperties",
    "symbol-variable",
    "Custom properties",
    entry.cssPropertiesDeclared.map((property) => customPropertyHoverRow(property, entry, context)),
  );
}

/** Formats owner-aware surfaces for the record hover. */
function hoverPartSurfaces(
  entry: RecordHoverEntry,
  context: RecordHoverContext,
  kind: "pseudo" | "state",
): string[] {
  return formatPartSurfaceRows(
    entry.parts,
    (text) => context.styled(text, "field"),
    (text) => hoverDescriptionDash(entry, text, context),
    kind,
  ).map(([label, description]) => `- ${label}${description}`);
}

/** Adds function, slot, animation, layer, condition, and reference lists. */
function addRecordHoverListsSecond(entry: RecordHoverEntry, context: RecordHoverContext): void {
  setHoverList(
    context,
    "functions",
    "symbol-method",
    "Functions",
    entry.functions.map(
      (item) =>
        `- ${context.styled(`${item.name}${PAREN_OPEN_CHAR}${PAREN_CLOSE_CHAR}`, "method")}${hoverDescriptionDash(entry, item.description, context)}`,
    ),
  );
  setHoverList(
    context,
    "slots",
    "symbol-parameter",
    "Slots",
    entry.slots.map(
      (item) =>
        `- ${context.styled(item.name, "field")}${hoverDescriptionDash(entry, item.description, context)}`,
    ),
  );
  setHoverList(
    context,
    "animations",
    "play",
    "Animations",
    entry.animations.map(
      (item) =>
        `- ${context.styled(item.name, "method")}${hoverDescriptionDash(entry, item.description, context)}`,
    ),
  );
  setHoverList(
    context,
    "layers",
    "layers",
    "Layers",
    entry.layers.map(
      (item) =>
        `- ${context.styled(item.name, "class")}${hoverDescriptionDash(entry, item.description, context)}`,
    ),
  );
  setHoverList(
    context,
    "conditions",
    "filter",
    "Conditions",
    entry.conditions.map(
      (item) =>
        `- ${codeSpan(`${AT_CHAR}${item.type} ${item.query}`)}${hoverDescriptionDash(entry, item.description, context)}`,
    ),
  );
}

/** Adds related links and private tasks to the record hover. */
function addRecordHoverReferences(entry: RecordHoverEntry, context: RecordHoverContext): void {
  setHoverList(
    context,
    "see",
    "references",
    "See also",
    hoverRemarkKind(entry, "see", context.references).map((text) => `- ${escapeHoverProse(text)}`),
  );
  setHoverList(
    context,
    "todos",
    "checklist",
    "To do",
    entry.todos.map((item) => `- ${privateHoverLabel(escapeHoverProse(item))}`),
  );
}

/** Renders the record structure section and its variants. */
function recordStructureFragment(entry: RecordHoverEntry, context: RecordHoverContext): string[] {
  const mode = hoverSectionMode(
    context,
    "structure",
    Boolean(entry.structure?.length || entry.structureVariants?.length),
  );
  if (mode === "skip") return [];
  const fragment = ["", bold(`${context.icon("list-tree")}Structure`)];
  if (mode === "empty") {
    fragment.push("", emptySection);
    return fragment;
  }
  if (entry.structureDescription) {
    fragment.push("", hoverDescription(entry, entry.structureDescription, context.references));
  }
  if (entry.structureVariants?.length) {
    fragment.push("", `${MARKDOWN_BACKTICK_FENCE_TEXT}css`);
    entry.structureVariants.forEach((variant, index) => {
      if (index > 0) fragment.push("");
      fragment.push(
        `${FORWARD_SLASH_CHAR}${ASTERISK_CHAR} Variant: ${variant.name ?? `Variant ${index + 1}`} ${COMMENT_END_TEXT}`,
        ...renderStructureTree(variant.nodes),
      );
    });
    fragment.push(MARKDOWN_BACKTICK_FENCE_TEXT);
    return escapeHoverProse(fragment.join("\n")).split("\n");
  }
  fragment.push(
    "",
    `${MARKDOWN_BACKTICK_FENCE_TEXT}css`,
    ...renderStructureTree(entry.structure ?? []),
    MARKDOWN_BACKTICK_FENCE_TEXT,
  );
  return escapeHoverProse(fragment.join("\n")).split("\n");
}

/** Formats an example according to its prose mode and inferred language. */
function formatRecordExample(text: string, mode: string | undefined): string {
  if (mode === "plain") return plainHoverProse(text);
  if (mode === "markdown") return unescapeInlineOpeners(text, "markdown");
  const example = text.trim();
  if (MARKDOWN_BACKTICK_FENCE_LINE_PREFIX.exec(example) !== null) return example;
  const language = example.includes(LESS_THAN_CHAR) ? "html" : "css";
  return `${MARKDOWN_BACKTICK_FENCE_TEXT}${language}\n${example}\n${MARKDOWN_BACKTICK_FENCE_TEXT}`;
}

/** Renders the selected examples section for a record hover. */
function recordExamplesFragment(
  entry: RecordHoverEntry,
  context: RecordHoverContext,
  filter: ExampleFilter | null | undefined,
): string[] {
  const examples = selectExampleIndices(entry, filter, context.author);
  const mode = hoverSectionMode(context, "examples", examples.length > 0);
  if (mode === "skip") return [];
  const fragment = ["", bold(`${context.icon("book")}Example${examples.length > 1 ? "s" : ""}`)];
  if (mode === "empty") {
    fragment.push("", emptySection);
    return fragment;
  }
  for (const exampleIndex of examples) {
    const example = entry.examples[exampleIndex];
    const text = example.prose?.links?.length
      ? hoverLinkedProse(example.prose, context.references)
      : formatRecordExample(example.text, example.prose?.mode);
    const formatted = escapeHoverProse(text);
    fragment.push(
      "",
      example.private || example.prose?.private ? privateHoverLabel(formatted) : formatted,
    );
  }
  return fragment;
}

/** Renders a record hover in compact or configurable section mode. */
export function renderRecordHover(
  base: string,
  index: CssDocIndex,
  detail: HoverDetail,
  sections: HoverSections | undefined,
  sectionOrder: HoverSectionOrder | undefined,
  exampleFilter: ExampleFilter | null | undefined,
  presentation: HoverPresentation,
  references: HoverReferenceContext,
): Hover | undefined {
  const original = index.componentForClass(base);
  if (!original) return undefined;
  return renderSelectedRecordHover(
    original,
    index,
    detail,
    sections,
    sectionOrder,
    exampleFilter,
    presentation,
    references,
  );
}

/** Renders an already resolved record without resolving it again by class. */
export function renderSelectedRecordHover(
  original: RecordHoverEntry,
  index: CssDocIndex,
  detail: HoverDetail,
  sections: HoverSections | undefined,
  sectionOrder: HoverSectionOrder | undefined,
  exampleFilter: ExampleFilter | null | undefined,
  presentation: HoverPresentation,
  references: HoverReferenceContext,
  heading?: string,
): Hover | undefined {
  const entry = editorViewEntry(original, index, references);
  if (!entry) return undefined;
  const ownerReferences = referencesForEntry(references, original);
  const context = recordHoverContext(index, detail, sections, presentation, ownerReferences);
  const lines = recordHoverHeading(entry, context, heading);
  const deprecatedLine = recordHoverDeprecated(entry, context);
  if (detail === "compact") {
    return compactRecordHover(entry, lines, deprecatedLine, ownerReferences);
  }

  addRecordHoverProse(entry, context, deprecatedLine);
  addRecordHoverListsFirst(entry, context);
  addRecordHoverListsSecond(entry, context);
  addRecordHoverReferences(entry, context);
  const structure = recordStructureFragment(entry, context);
  if (structure.length > 0) context.fragments.structure = structure;
  const examples = recordExamplesFragment(entry, context, exampleFilter);
  if (examples.length > 0) context.fragments.examples = examples;
  const order = sectionOrder?.length ? sectionOrder : HOVER_SECTION_KEYS;
  for (const key of order) {
    const fragment = context.fragments[key];
    if (fragment) lines.push(...fragment);
  }
  return { contents: sanitizeMarkdownLinks(lines.join("\n")) };
}
