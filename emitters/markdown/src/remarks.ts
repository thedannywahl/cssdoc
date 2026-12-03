import type { CssDocEntry, CssDocProseLink } from "@cssdoc/core";
import {
  targetedModifierRemarkSpans,
  type TargetedModifierRemark,
  type ReferenceRenderContext,
} from "@cssdoc/index";

import { fencedBlock } from "./fence.ts";
import { linkedProse, normalizeProseMarkdown } from "./prose.ts";

/** Prose body queued for a rendered remarks section. */
type RemarkSectionBody = {
  text: string;
  mode: "plain" | "markdown";
  span?: { start: number; end: number };
  links?: readonly CssDocProseLink[];
};

/** Display labels for built-in remark kinds. */
const REMARK_SECTION_TITLES: Readonly<Record<string, string>> = {
  usage: "Usage",
  compat: "Browser support",
  a11y: "Accessibility",
  see: "See also",
  todo: "To-do",
  deprecation: "Deprecation",
  alias: "Alias",
};

/** Builds the rendered section title for one remark kind. */
function remarkSectionTitle(kind: string | undefined): string {
  if (!kind) return "Remarks";
  return (
    REMARK_SECTION_TITLES[kind] ??
    kind
      .split("-")
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(" ")
  );
}

/** Collects record-level remarks while leaving resolved targeted guidance beside its modifier. */
function collectRemarkSections(
  entry: CssDocEntry,
  targeted: ReadonlyMap<string, readonly TargetedModifierRemark[]>,
): Map<string | undefined, RemarkSectionBody[]> {
  const sections = new Map<string | undefined, RemarkSectionBody[]>();
  collectProseRemarks(entry, sections, targetedModifierRemarkSpans(targeted));
  collectLegacyRemarks(entry, sections);
  sortRemarkSections(sections);
  return sections;
}

/** Adds one body to its remark-kind section. */
function addRemarkBody(
  sections: Map<string | undefined, RemarkSectionBody[]>,
  kind: string | undefined,
  body: RemarkSectionBody,
): void {
  const bodies = sections.get(kind) ?? [];
  bodies.push(body);
  sections.set(kind, bodies);
}

/** Collects source-mapped remarks. */
function collectProseRemarks(
  entry: CssDocEntry,
  sections: Map<string | undefined, RemarkSectionBody[]>,
  targetedSpans: ReadonlySet<string>,
): void {
  for (const body of entry.prose ?? []) {
    if (
      body.tag === "remarks" &&
      body.enabled !== false &&
      !targetedSpans.has(`${body.span.start}:${body.span.end}`)
    ) {
      addRemarkBody(sections, body.remarkKind, {
        text: body.text,
        mode: body.mode,
        span: body.span,
        links: body.links,
      });
    }
  }
}

/** Adds model-only general remarks from manually constructed entries. */
function collectLegacyRemarks(
  entry: CssDocEntry,
  sections: Map<string | undefined, RemarkSectionBody[]>,
): void {
  if (entry.remarks && !entry.prose?.some((body) => body.field === "remarks")) {
    addRemarkBody(sections, undefined, { text: entry.remarks, mode: "markdown" });
  }
}

/** Keeps authored bodies within each section in source order. */
function sortRemarkSections(sections: Map<string | undefined, RemarkSectionBody[]>): void {
  for (const bodies of sections.values()) {
    bodies.sort(
      (a, b) =>
        (a.span?.start ?? Number.MAX_SAFE_INTEGER) - (b.span?.start ?? Number.MAX_SAFE_INTEGER),
    );
  }
}

/** Renders one remark body according to its retained prose mode. */
function renderRemarkBody(body: RemarkSectionBody, references: ReferenceRenderContext): string {
  return linkedProse(body, references, normalizeProseMarkdown);
}

/** Appends one section's authored bodies and optional usage import without replacing fragments. */
function appendRemarkSection(
  lines: string[],
  kind: string | undefined,
  bodies: readonly RemarkSectionBody[],
  importSnippet: string | undefined,
  references: ReferenceRenderContext,
): void {
  lines.push(`## ${remarkSectionTitle(kind)}`, "");
  for (const body of bodies) {
    lines.push(renderRemarkBody(body, references), "");
  }
  if (kind === "usage" && importSnippet) lines.push(...fencedBlock("css", importSnippet), "");
}

/** Renders each populated remark-kind section and retains import-only usage sections. */
export function remarkSections(
  entry: CssDocEntry,
  importSnippet: string | undefined,
  fragments: Record<string, string[]>,
  targeted: ReadonlyMap<string, readonly TargetedModifierRemark[]>,
  references: ReferenceRenderContext,
): Array<`remarks:${string}`> {
  const sections = collectRemarkSections(entry, targeted);
  if (importSnippet && !sections.has("usage")) sections.set("usage", []);
  for (const [kind, bodies] of sections) {
    const key = kind === undefined ? "remarks" : `remarks:${kind}`;
    const lines = fragments[key] ?? [];
    fragments[key] = lines;
    appendRemarkSection(lines, kind, bodies, importSnippet, references);
  }
  return [...sections.keys()]
    .filter((kind): kind is string => kind !== undefined)
    .map((kind): `remarks:${string}` => `remarks:${kind}`);
}
