/**
 * `@cssdoc/html` — render the `@cssdoc/core` model to standalone, self-contained HTML: one page per
 * record plus an index, each with inline styles and no build step. The TypeDoc default-theme analog.
 *
 * @module \@cssdoc/html
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";

import {
  type CssDocEntry,
  type ExampleFilter,
  type StructureNode,
  resolveEntryDestination,
  isPortableSourceKey,
  safeProseUrl,
  selectExampleIndices,
} from "@cssdoc/core";
import { explicitModifierTarget } from "@cssdoc/core/selectors";
import { type ModelInput, resolveModelInput as resolveEntries } from "@cssdoc/embedded";
import {
  entriesForProject,
  linkedProseBody,
  projectPublicSnapshot,
  resolveSnapshotProseLinks,
  resolveTargetedModifierRemarks,
  type PublicProseContext,
  type ReferenceLookup,
  type ReferenceRenderContext,
  type ResolvedProject,
  type CssDocIndex,
  type TargetedModifierRemark,
} from "@cssdoc/index";
import { preflightOutputDestinations } from "@cssdoc/index/output";
import {
  AMPERSAND_CHAR,
  GREATER_THAN_CHAR,
  LESS_THAN_CHAR,
  QUOTE_DOUBLE_CHAR,
} from "@cssdoc/regex";

import { renderLinkedProse, renderProse } from "./prose.ts";

export type { ModelInput } from "@cssdoc/embedded";

/** Escapes text for safe inclusion in HTML text and attribute values. */
const esc = (text: string | undefined): string =>
  (text ?? "")
    .replaceAll(AMPERSAND_CHAR, "&amp;")
    .replaceAll(LESS_THAN_CHAR, "&lt;")
    .replaceAll(GREATER_THAN_CHAR, "&gt;")
    .replaceAll(QUOTE_DOUBLE_CHAR, "&quot;")
    .replaceAll("{", "&#123;")
    .replaceAll("}", "&#125;");

/** Renders an optional value in an escaped code element. */
const code = (text: string | undefined): string => (text ? `<code>${esc(text)}</code>` : "—");

/** Renders optional prose as HTML. */
const prose = (text: string | undefined): string => (text ? renderProse(text, true) : "");

/** Renders a duplicated model field when its source bodies agree on links. */
function linkedDescription(
  entry: CssDocEntry,
  text: string | undefined,
  references: ReferenceRenderContext,
): string {
  const body = linkedProseBody(entry, text);
  return body ? renderLinkedProse(body, true, references) : prose(text);
}

// Base64 encode helper for TypeScript 6 compatibility (Uint8Array.toBase64 is ES2026)
/** Encodes SVG bytes as a base64 string. */
const toBase64 = (bytes: Uint8Array): string => Buffer.from(bytes).toString("base64");

// Embed the shared mark as a favicon data URI so generated pages stay self-contained.
/** Stores the shared vector mark embedded in generated pages. */
const ICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128"><mask id="cut"><rect x="8" y="8" width="112" height="112" rx="24" fill="white"/><g fill="none" stroke="black" stroke-linecap="round" stroke-linejoin="round"><g stroke-width="7"><path d="M 84 64 q -6 0 -6 6 l 0 11 q 0 6 -6 6 q 6 0 6 6 l 0 11 q 0 6 6 6"/><path d="M 100 64 q 6 0 6 6 l 0 11 q 0 6 6 6 q -6 0 -6 6 l 0 11 q 0 6 -6 6"/></g><g stroke-width="5"><path d="M 92 80 L 92 94"/><path d="M 86 83.5 L 98 90.5"/><path d="M 86 90.5 L 98 83.5"/></g></g></mask><rect x="8" y="8" width="112" height="112" rx="24" fill="#007352" mask="url(#cut)"/></svg>`;
/** Embeds the shared mark as a light-mode SVG data URI. */
const FAVICON = `data:image/svg+xml;base64,${toBase64(new TextEncoder().encode(ICON_SVG))}`;
/** Embeds the dark-mode color variant as an SVG data URI. */
const FAVICON_DARK = `data:image/svg+xml;base64,${toBase64(new TextEncoder().encode(ICON_SVG.replace("#007352", "#2BC692")))}`;

/** Defines the inline styles included in every generated page. */
const STYLE = `
:root { color-scheme: light dark; }
body { font: 16px/1.5 system-ui, sans-serif; max-width: 60rem; margin: 2rem auto; padding: 0 1rem; }
h1 { margin-bottom: 0.25rem; } h2 { margin-top: 2rem; border-bottom: 1px solid #8884; padding-bottom: 0.2rem; }
code { font-family: ui-monospace, monospace; background: #8881; padding: 0.1em 0.3em; border-radius: 3px; }
table { border-collapse: collapse; width: 100%; margin: 0.5rem 0; }
th, td { text-align: left; padding: 0.4rem 0.6rem; border-bottom: 1px solid #8883; vertical-align: top; }
.badge { font-size: 0.75rem; border: 1px solid #8886; border-radius: 999px; padding: 0.05em 0.5em; }
.warn { background: #f5a5; border-left: 3px solid #d80; padding: 0.5rem 0.75rem; border-radius: 3px; }
pre { background: #8881; padding: 0.75rem; border-radius: 4px; overflow: auto; }
a { color: inherit; }
.prose-plain { white-space: pre-wrap; }
`;

/** Wraps page content in a self-contained HTML document. */
function doc(title: string, body: string): string {
  return `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title><link rel="icon" href="${FAVICON}"><link rel="icon" media="(prefers-color-scheme: dark)" href="${FAVICON_DARK}"><style>${STYLE}</style></head>
<body>
${body}
</body>
</html>
`;
}

/** Renders a table from headers and preformatted cell content. */
function table(headers: string[], rows: string[][]): string {
  if (rows.length === 0) return "";
  const head = `<tr>${headers.map((h) => `<th>${esc(h)}</th>`).join("")}</tr>`;
  const body = rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("\n");
  return `<table>${head}\n${body}</table>`;
}

/** Renders structure nodes and their variants as nested HTML lists. */
function structureList(nodes: StructureNode[]): string {
  if (nodes.length === 0) return "";
  const items = nodes
    .map((n) => {
      if (n.variants !== undefined) {
        // A nested `@variant` group: this position is exactly one of these alternatives.
        const alts = n.variants
          .map((v, i) => `<li>${esc(v.name ?? `Variant ${i + 1}`)}${structureList(v.nodes)}</li>`)
          .join("");
        return `<li>(choose one)<ul>${alts}</ul></li>`;
      }
      const label = n.name ? `${esc(n.name)} (${code(n.selector)})` : code(n.selector);
      return `<li>${label}${structureList(n.children)}</li>`;
    })
    .join("");
  return `<ul>${items}</ul>`;
}

/** Adds a safe link back to the index when one is available. */
function pageIndexLink(indexHref: string | undefined): string[] {
  if (!indexHref) return [];
  const link = safeProseUrl(indexHref) ? `<a href="${esc(indexHref)}">← Index</a>` : "← Index";
  return [`<p>${link}</p>`];
}

/** Renders a record title, release metadata, class, and summary. */
function pageHeading(entry: CssDocEntry, references: ReferenceRenderContext): string {
  const stage = entry.releaseStage ? ` <span class="badge">${esc(entry.releaseStage)}</span>` : "";
  const visibility = entry.visibility === "internal" ? ' <span class="badge">internal</span>' : "";
  const summary = entry.prose?.find((body) => body.field === "summary");
  return [
    `<h1>${esc(entry.name)}${stage}${visibility}</h1>`,
    `<div>${code(entry.className)}${entry.summary && !summary ? ` — ${prose(entry.summary)}` : ""}</div>`,
    ...(entry.summary && summary
      ? [
          renderLinkedProse(
            { ...summary, text: summary.links?.length ? summary.text : entry.summary },
            false,
            references,
          ),
        ]
      : []),
  ].join("\n");
}

/** Renders a warning for a deprecated record. */
function deprecatedSection(entry: CssDocEntry): string[] {
  if (!entry.deprecated) return [];
  return [`<div class="warn"><strong>Deprecated</strong> — ${prose(entry.deprecated)}</div>`];
}

/** Renders record remarks using their configured prose mode. */
function remarksSection(
  entry: CssDocEntry,
  omitRecordRemarks: boolean,
  targetedSpans: ReadonlySet<string>,
  references: ReferenceRenderContext,
): string[] {
  const bodies =
    entry.prose?.filter(
      (item) =>
        item.tag === "remarks" &&
        item.enabled !== false &&
        !targetedSpans.has(`${item.span.start}:${item.span.end}`),
    ) ?? [];
  if (bodies.length > 0) {
    return bodies.map((body) => renderLinkedProse(body, false, references));
  }
  return entry.remarks && !omitRecordRemarks ? [renderProse(entry.remarks)] : [];
}

/** Renders optional since and group metadata. */
function pageMeta(entry: CssDocEntry): string[] {
  const meta = [
    entry.since && `<strong>Since:</strong> ${esc(entry.since)}`,
    entry.group && `<strong>Group:</strong> ${esc(entry.group)}`,
  ].filter(Boolean);
  return meta.length > 0 ? [`<p>${meta.join(" · ")}</p>`] : [];
}

/** Builds the record page introduction and metadata. */
function pageIntro(
  entry: CssDocEntry,
  indexHref: string | undefined,
  omitRecordRemarks: boolean,
  targetedSpans: ReadonlySet<string>,
  references: ReferenceRenderContext,
): string[] {
  return [
    ...pageIndexLink(indexHref),
    pageHeading(entry, references),
    ...deprecatedSection(entry),
    ...remarksSection(entry, omitRecordRemarks, targetedSpans, references),
    ...pageMeta(entry),
  ];
}

/** Creates a helper that appends non-empty titled sections. */
function pageSection(parts: string[]): HtmlSection {
  return (title, html) => {
    if (html) parts.push(`<h2>${title}</h2>`, html);
  };
}

/**
 * Render one record to a standalone HTML page with inline styles.
 *
 * @param sourceEntry - The record to render, including internal records if passed directly.
 * @param options - Optional index link and example-label filter. Unsafe index URLs are shown as
 * unlinked text.
 * @param context - Output destinations and consumer-side provider prefixes.
 * @returns A complete HTML document.
 */
export function renderPage(
  sourceEntry: CssDocEntry,
  options: {
    indexHref?: string;
    exampleFilter?: ExampleFilter | null;
    includePrivate?: boolean;
    lookupFor?: (context: PublicProseContext) => ReferenceLookup;
  } = {},
  context?: ReferenceRenderContext,
): string {
  const references = context ?? { baseHref: "./", extension: ".html" };
  const projection = {
    includePrivate: options.includePrivate,
    lookupFor: options.lookupFor,
    includeInternal: sourceEntry.visibility === "internal",
    literalText: (text) => esc(text),
  } satisfies Parameters<typeof projectPublicSnapshot>[1];
  const [entry] = options.includePrivate
    ? resolveSnapshotProseLinks([sourceEntry], projection)
    : projectPublicSnapshot([sourceEntry], projection);
  return renderProjectedPage(entry, options, references);
}

/** Renders an entry after its full workspace has been projected. */
function renderProjectedPage(
  entry: CssDocEntry,
  options: { indexHref?: string; exampleFilter?: ExampleFilter | null; includePrivate?: boolean },
  references: ReferenceRenderContext,
): string {
  const targeted = resolveTargetedModifierRemarks(entry, {
    includePrivate: options.includePrivate,
  });
  const targetedSpans = new Set(
    [...targeted.byModifier.values()].flatMap((remarks) =>
      remarks.map(({ span }) => `${span.start}:${span.end}`),
    ),
  );
  const parts = pageIntro(
    entry,
    options.indexHref,
    targeted.omitRecordRemarks,
    targetedSpans,
    references,
  );
  const section = pageSection(parts);
  htmlMemberSections(entry, section, targeted.byModifier, references);
  htmlStateSections(entry, section, references);
  htmlDeclarationSections(entry, section, references);
  htmlClosingSections(entry, options.exampleFilter, section, references, options.includePrivate);
  return doc(entry.name, parts.join("\n"));
}

/** Describes the callback used to append a titled HTML section. */
type HtmlSection = (title: string, html: string) => void;

/** Formats deprecation and alias details for one modifier. */
function modifierStatusDetails(
  modifier: CssDocEntry["modifiers"][number],
  targeted: readonly TargetedModifierRemark[],
  references: ReferenceRenderContext,
): string[] {
  const details: string[] = [];
  if (modifier.deprecated) {
    details.push(
      htmlModifierStatus(
        "Deprecated",
        "use",
        modifier.deprecated,
        targeted,
        "deprecation",
        references,
      ),
    );
  }
  if (modifier.alias) {
    details.push(
      htmlModifierStatus("Alias", "maps to", modifier.alias, targeted, "alias", references),
    );
  }
  return details;
}

/** Formats a modifier relationship and its targeted guidance. */
function htmlModifierStatus(
  label: string,
  verb: string,
  relationship: { canonical?: string; target?: string; note?: string },
  targeted: readonly TargetedModifierRemark[],
  kind: "deprecation" | "alias",
  references: ReferenceRenderContext,
): string {
  const via = relationship.canonical
    ? `${verb} ${code(explicitModifierTarget(relationship.target) ?? `.${relationship.canonical}`)}`
    : prose(relationship.note);
  const guidance = targeted
    .filter((remark) => remark.kind === kind)
    .map((remark) => renderLinkedProse(remark, true, references));
  const notes = [via, ...guidance].filter(Boolean);
  return `<em>${label}</em>${notes.length > 0 ? ` — ${notes.join(" ")}` : ""}`;
}

/** Builds a table row for a modifier and its status or description. */
function modifierRow(
  modifier: CssDocEntry["modifiers"][number],
  targeted: readonly TargetedModifierRemark[],
  description: (text: string | undefined) => string,
  references: ReferenceRenderContext,
): string[] {
  const details = modifierStatusDetails(modifier, targeted, references);
  if (details.length === 0 && modifier.description) details.push(description(modifier.description));
  if (modifier.affects?.length) {
    const effects = modifier.affects.map(
      (effect) =>
        `${code(effect.target)}${effect.description ? ` — ${description(effect.description)}` : ""}`,
    );
    details.push(`<em>Affects</em>: ${effects.join("; ")}`);
  }
  const detailsText = details.join(" ") || "—";
  const label = modifier.selector
    ? `${code(modifier.name)} (${code(modifier.selector)})`
    : code(`.${modifier.name}`);
  return [label, detailsText];
}

/** Renders annotation, modifier, part, and pseudo-element tables. */
function htmlMemberSections(
  entry: CssDocEntry,
  section: HtmlSection,
  targeted: ReadonlyMap<string, readonly TargetedModifierRemark[]>,
  references: ReferenceRenderContext,
): void {
  const description = (text: string | undefined) => linkedDescription(entry, text, references);
  const annotations = entry.annotations ?? [];
  const refs = entry.refs ?? [];
  section(
    "Annotations",
    (annotations.length > 0
      ? table(
          ["Ref", "Annotation"],
          annotations.map((a) => [code(String(a.ref)), description(a.text)]),
        )
      : "") +
      (refs.length > 0
        ? `<p><strong>Refs:</strong> ${refs
            .map((r) => code(String(typeof r === "object" ? r.ref : r)))
            .join(", ")}</p>`
        : ""),
  );

  section(
    "Modifiers",
    table(
      ["Modifier", "Description"],
      entry.modifiers.map((modifier) =>
        modifierRow(modifier, targeted.get(modifier.name) ?? [], description, references),
      ),
    ),
  );
  section(
    "Parts",
    table(
      ["Part", "Description"],
      entry.parts.map((p) => [
        p.selector ? `${code(p.name)} (${code(p.selector)})` : code(`.${p.name}`),
        description(p.description) || "—",
      ]),
    ),
  );
  section(
    "Shadow parts",
    table(
      ["Part", "Description"],
      entry.shadowParts.map((p) => [code(`::part(${p.name})`), description(p.description) || "—"]),
    ),
  );
  section(
    "Pseudo-elements",
    table(
      ["Pseudo-element", "Description"],
      entry.pseudoElements.map((p) => [code(`::${p.name}`), description(p.description) || "—"]),
    ),
  );
}

/** Renders state and slot tables. */
function htmlStateSections(
  entry: CssDocEntry,
  section: HtmlSection,
  references: ReferenceRenderContext,
): void {
  const description = (text: string | undefined) => linkedDescription(entry, text, references);
  section(
    "States",
    table(
      ["State", "Description"],
      entry.states.map((s) => [
        code(
          s.kind === "custom"
            ? `:state(${s.name})`
            : s.kind === "pseudo-class"
              ? `:${s.name}`
              : `.${s.name}`,
        ),
        description(s.description) || "—",
      ]),
    ),
  );
  section(
    "Slots",
    table(
      ["Slot", "Description"],
      entry.slots.map((s) => [
        s.name ? code(s.name) : "<em>(default)</em>",
        description(s.description) || "—",
      ]),
    ),
  );
}

/** Renders custom-property and other declaration tables. */
function htmlDeclarationSections(
  entry: CssDocEntry,
  section: HtmlSection,
  references: ReferenceRenderContext,
): void {
  const description = (text: string | undefined) => linkedDescription(entry, text, references);
  section(
    "Custom properties",
    table(
      ["Property", "Type", "Default", "Description"],
      entry.cssPropertiesDeclared.map((p) => [
        code(p.name),
        code(p.syntax),
        code(p.defaultValue),
        description(p.description) || "—",
      ]),
    ),
  );
  htmlTokenSection(entry, section, references);
  section(
    "Functions",
    table(
      ["Function", "Parameters", "Returns", "Description"],
      entry.functions.map((f) => [
        code(f.name),
        f.parameters.map((p) => code(p)).join(", ") || "—",
        code(f.result),
        description(f.description) || "—",
      ]),
    ),
  );
  section(
    "Animations",
    table(
      ["Animation", "Description"],
      entry.animations.map((a) => [code(a.name), description(a.description) || "—"]),
    ),
  );
  section(
    "Cascade layers",
    table(
      ["Layer", "Description"],
      entry.layers.map((l) => [code(l.name), description(l.description) || "—"]),
    ),
  );
  htmlConditionSections(entry, section, description);
}

/** Renders consumed tokens that aren't already declared by this record. */
function htmlTokenSection(
  entry: CssDocEntry,
  section: HtmlSection,
  references: ReferenceRenderContext,
): void {
  const declaredNames = new Set(entry.cssPropertiesDeclared.map((property) => property.name));
  const consumed = entry.cssPropertiesConsumed.filter((token) => !declaredNames.has(token.name));
  const tokenProse = entry.tokenProse
    .map((item) => {
      const body = linkedProseBody(entry, item.text);
      return body ? renderLinkedProse(body, false, references) : renderProse(item.text);
    })
    .join("\n");
  section(
    "Tokens consumed",
    tokenProse +
      table(
        ["Token", "Description"],
        consumed.map((token) => [
          code(token.name),
          linkedDescription(entry, token.description, references) || "—",
        ]),
      ),
  );
}

/** Renders condition and scope tables. */
function htmlConditionSections(
  entry: CssDocEntry,
  section: HtmlSection,
  description: (text: string | undefined) => string,
): void {
  section(
    "Conditions",
    table(
      ["Type", "Query", "Description"],
      entry.conditions.map((c) => [
        esc(c.type),
        code(c.containerName ? `${c.containerName} ${c.query}` : c.query),
        description(c.description) || "—",
      ]),
    ),
  );
  section(
    "CSS scopes",
    table(
      ["Prelude", "Description"],
      entry.scopes.map((scope) => [
        code(scope.prelude || "—"),
        description(scope.description) || "—",
      ]),
    ),
  );
}

/** Renders structure, example, accessibility, and reference sections. */
function htmlClosingSections(
  entry: CssDocEntry,
  exampleFilter: ExampleFilter | null | undefined,
  section: HtmlSection,
  references: ReferenceRenderContext,
  includePrivate = false,
): void {
  if (entry.structureVariants?.length) {
    section(
      "Structure",
      (entry.structureDescription ? renderProse(entry.structureDescription) : "") +
        entry.structureVariants
          .map(
            (variant, i) =>
              `<h4>Variant: ${esc(variant.name ?? `Variant ${i + 1}`)}</h4>${structureList(variant.nodes)}`,
          )
          .join(""),
    );
  } else if (entry.structure?.length) {
    section(
      "Structure",
      (entry.structureDescription ? renderProse(entry.structureDescription) : "") +
        structureList(entry.structure),
    );
  }
  const examples = selectExampleIndices(entry, exampleFilter, includePrivate);
  if (examples.length > 0) {
    section(
      "Examples",
      examples
        .map((index) => {
          const example = entry.examples[index];
          return example.prose
            ? renderLinkedProse(
                {
                  ...example.prose,
                  text: example.prose.links?.length ? example.prose.text : example.text,
                },
                false,
                references,
              )
            : renderProse(example.text);
        })
        .join("\n"),
    );
  }
  if (entry.accessibility) section("Accessibility", renderProse(entry.accessibility));
  if (entry.see.length > 0) {
    section("See also", `<ul>${entry.see.map((s) => `<li>${esc(s.text)}</li>`).join("")}</ul>`);
  }
}

/**
 * Render a standalone index linking to record pages named `<record-name>.html`. Unsafe destinations
 * are shown as unlinked names.
 *
 * @param entries - Records to list, in display order.
 * @param options - Index title and whether to include internal records.
 * @param context - Output destinations and consumer-side provider prefixes.
 * @returns A complete HTML document.
 */
export function renderIndex(
  entries: readonly CssDocEntry[],
  options: {
    title?: string;
    includeInternal?: boolean;
    includePrivate?: boolean;
    lookupFor?: (context: PublicProseContext) => ReferenceLookup;
    destinations?: Readonly<Record<string, string>>;
  } = {},
  context?: ReferenceRenderContext,
): string {
  const title = options.title ?? "CSS API reference";
  const references = context ?? {
    baseHref: "./",
    extension: ".html",
    destinations: options.destinations,
  };
  const projection = {
    includePrivate: options.includePrivate,
    includeInternal: options.includeInternal,
    lookupFor: options.lookupFor,
    literalText: (text) => esc(text),
  } satisfies Parameters<typeof projectPublicSnapshot>[1];
  const projected = options.includePrivate
    ? resolveSnapshotProseLinks(entries, projection)
    : projectPublicSnapshot(entries, projection);
  const visibleEntries = options.includeInternal
    ? projected
    : projected.filter((entry) => entry.visibility !== "internal");
  const rows = visibleEntries.map((e) => {
    const href = `${resolveEntryDestination(e, options.destinations)}.html`;
    return [
      safeProseUrl(href) ? `<a href="${esc(href)}">${esc(e.name)}</a>` : esc(e.name),
      code(e.className),
      indexSummary(e, references),
    ];
  });
  return doc(title, `<h1>${esc(title)}</h1>\n${table(["Name", "Class", "Summary"], rows)}`);
}

/** Renders a linked record summary inside the index table. */
function indexSummary(entry: CssDocEntry, references: ReferenceRenderContext): string {
  const body = entry.prose?.find((item) => item.field === "summary");
  if (!entry.summary || !body?.links?.length) return prose(entry.summary) || "—";
  return renderLinkedProse(body, true, references);
}

/** Options for {@link buildHtml}. */
export interface BuildHtmlOptions extends Omit<ModelInput, "css"> {
  /** One CSS source; omit when passing a project or entries. */
  css?: string;
  /** Resolved authoring project from `@cssdoc/config`. */
  project?: ResolvedProject;
  /** A prebuilt authoring index. */
  index?: CssDocIndex;
  /** Output directory, created if needed. Existing generated files are overwritten. */
  outDir: string;
  /** Index title; defaults to `CSS API reference`. */
  title?: string;
  /** Optional example-label filter for record pages. */
  exampleFilter?: ExampleFilter | null;
  /** Include records marked `{@private}`; defaults to false. */
  includeInternal?: boolean;
  /** Include private authoring content without public projection. */
  includePrivate?: boolean;
  /** Resolve private-link visibility in the original prose source. */
  lookupFor?: (context: PublicProseContext) => ReferenceLookup;
  /** Explicit portable output slugs keyed by record reference. */
  destinations?: Readonly<Record<string, string>>;
}

/** What {@link buildHtml} produced. */
export interface BuildHtmlResult {
  /** Visible records, sorted by name. */
  entries: CssDocEntry[];
  /** Paths of the generated record pages, in entry order. */
  pages: string[];
  /** Path of the generated index page. */
  indexPath: string;
}

/**
 * Resolve the input model and write one HTML page per visible record plus `index.html`. Records are
 * sorted by name; internal records are omitted unless explicitly included.
 *
 * @param options - Input, output directory, and rendering options.
 * @returns The selected entries and written paths.
 * @throws If parsing plain CSS or a filesystem operation fails. Embedded-source parsing returns no
 * records on failure.
 */
export function buildHtml(options: BuildHtmlOptions): BuildHtmlResult {
  const originalEntries = entriesFromBuildInput(options);
  const projection = {
    includePrivate: options.includePrivate,
    includeInternal: options.includeInternal,
    lookupFor: options.project?.lookupFor ?? options.lookupFor,
    configuration: options.project?.configuration ?? options.configuration,
    literalText: (text) => esc(text),
  } satisfies Parameters<typeof projectPublicSnapshot>[1];
  const projectedEntries = options.includePrivate
    ? resolveSnapshotProseLinks(originalEntries, projection)
    : projectPublicSnapshot(originalEntries, projection);
  const entries = projectedEntries
    .filter((entry) => options.includeInternal || entry.visibility !== "internal")
    .toSorted((a, b) => a.name.localeCompare(b.name));
  preflightOutputDestinations(entries, options.outDir, "html", options.destinations, [
    "index.html",
  ]);
  mkdirSync(options.outDir, { recursive: true });
  const pages = entries.map((entry) => writePage(entry, options));
  const indexPath = join(options.outDir, "index.html");
  writeFileSync(
    indexPath,
    renderIndex(
      entries,
      {
        title: options.title,
        includeInternal: true,
        includePrivate: true,
        destinations: options.destinations,
      },
      {
        baseHref: "./",
        extension: ".html",
        destinations: options.destinations,
        providers: options.project?.providers,
      },
    ),
  );
  return { entries, pages, indexPath };
}

/** Writes a record page with workspace links relative to its output directory. */
function writePage(entry: CssDocEntry, options: BuildHtmlOptions): string {
  const path = join(options.outDir, `${resolveEntryDestination(entry, options.destinations)}.html`);
  mkdirSync(dirname(path), { recursive: true });
  const baseHref = relative(dirname(path), options.outDir).replaceAll("\\", "/") || ".";
  writeFileSync(
    path,
    renderProjectedPage(
      entry,
      {
        indexHref: relative(dirname(path), join(options.outDir, "index.html")).replaceAll(
          "\\",
          "/",
        ),
        exampleFilter: options.exampleFilter,
        includePrivate: true,
      },
      {
        baseHref,
        extension: ".html",
        destinations: options.destinations,
        providers: options.project?.providers,
      },
    ),
  );
  return path;
}

/** Selects project records or resolves the source input. */
function entriesFromBuildInput(options: BuildHtmlOptions): CssDocEntry[] {
  if (options.project) {
    validateProjectInput(options);
    return entriesForProject(options.project);
  }
  if (options.index) {
    validateIndexInput(options);
    return [...options.index.entries];
  }
  if (options.entries && (options.css !== undefined || options.sourceKey !== undefined)) {
    throw new TypeError("Pass either entries or a CSS source, not both.");
  }
  if (options.entries === undefined && options.css === undefined) {
    throw new TypeError("A project, index, entries, or CSS source is required.");
  }
  if (options.css !== undefined) {
    if (typeof options.css !== "string") throw new TypeError("CSS must be a single source string.");
    if (!isPortableSourceKey(options.sourceKey)) {
      throw new TypeError("A portable sourceKey is required with CSS.");
    }
  }
  return resolveEntries(options);
}

/** Rejects source inputs that would be ignored by a resolved project. */
function validateProjectInput(options: BuildHtmlOptions): void {
  if (
    options.css !== undefined ||
    options.index !== undefined ||
    options.sourceKey !== undefined ||
    options.entries !== undefined ||
    options.lookupFor !== undefined ||
    options.configuration !== undefined ||
    options.lang !== undefined ||
    options.dialect !== undefined
  ) {
    throw new TypeError("Pass either a project or source entries and parser options, not both.");
  }
}

/** Rejects source inputs that would be ignored by a prebuilt index. */
function validateIndexInput(options: BuildHtmlOptions): void {
  if (
    options.entries !== undefined ||
    options.css !== undefined ||
    options.sourceKey !== undefined ||
    options.lang !== undefined ||
    options.dialect !== undefined
  ) {
    throw new TypeError("Pass either an index or source entries and parser options, not both.");
  }
}
