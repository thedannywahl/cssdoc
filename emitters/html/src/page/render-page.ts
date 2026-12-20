import type { CssDocConfiguration, CssDocEntry, ExampleFilter } from "@cssdoc/core";
import {
  projectRenderSnapshot,
  relatedReferenceResolver,
  resolveTargetedModifierRemarks,
  targetedModifierRemarkSpans,
  defaultSectionOrder,
  type PublicProseContext,
  type ReferenceLookup,
  type ReferenceRenderContext,
  type SectionKey,
} from "@cssdoc/index";

import { escapeHtml, renderDocument } from "../document.ts";
import { renderLinkedProse, renderProse } from "../prose.ts";
import {
  code,
  pageIndexLink,
  pageMeta,
  pageSection,
  remarksSections,
  type HtmlRenderedSection,
  type RelatedResolver,
} from "../sections.ts";
import { subcomponents, type Subcomponent } from "../subcomponents.ts";
import { resolveHtmlDocumentOptions, type HtmlDocumentOptions } from "../theme.ts";
import { linkedDescription } from "./description.ts";
import { renderRecordSections } from "./render-sections.ts";
import {
  htmlClosingSections,
  htmlCustomBlockSection,
  htmlDeclarationSections,
  htmlMemberSections,
  htmlRelatedSection,
  htmlStateSections,
  htmlSubcomponentSection,
} from "./sections.ts";

/** Matches custom inline aliases that require an active configuration. */
const CUSTOM_BLOCK_ALIAS_LOOKUP = /\{@(?:refalias|reference)\b/u;

/** Reports custom-block alias syntax that needs an active configuration. */
function hasCustomBlockAliasLookup(entry: CssDocEntry): boolean {
  return (
    entry.customBlockData?.occurrences.some((occurrence) =>
      [
        occurrence.rawText,
        ...(occurrence.state === "untyped" ? [] : [occurrence.rawValue, occurrence.prose]),
      ]
        .filter((text): text is string => typeof text === "string")
        .some((text) => CUSTOM_BLOCK_ALIAS_LOOKUP.test(text)),
    ) ?? false
  );
}

/** Options shared by the direct and workspace-projected record renderers. */
interface ProjectedPageOptions extends HtmlDocumentOptions {
  indexHref?: string;
  exampleFilter?: ExampleFilter | null;
  includePrivate?: boolean;
  sectionOrder?: readonly SectionKey[];
}

/** Options accepted by direct single-record rendering. */
interface DirectPageOptions extends ProjectedPageOptions {
  configuration?: CssDocConfiguration;
  lookupFor?: (context: PublicProseContext) => ReferenceLookup;
  resolveComponent?: (name: string) => Subcomponent | undefined;
  members?: readonly Subcomponent[];
}

/** Projects and renders one record supplied directly by a consumer. */
export function renderRecordPage(
  sourceEntry: CssDocEntry,
  options: DirectPageOptions = {},
  context?: ReferenceRenderContext,
): string {
  if (options.configuration === undefined && hasCustomBlockAliasLookup(sourceEntry)) {
    throw new Error(
      "Cannot safely project custom block inline tag @refalias; supply its active configuration.",
    );
  }
  const documentOptions = resolveHtmlDocumentOptions(options);
  const references = context ?? { baseHref: "./", extension: ".html" };
  const [entry] = projectRenderSnapshot([sourceEntry], {
    includePrivate: options.includePrivate,
    lookupFor: options.lookupFor,
    configuration: options.configuration,
    proseLookupFor: options.lookupFor
      ? undefined
      : () => ({ workspace: { complete: false, sources: [] } }),
    includeInternal: sourceEntry.visibility === "internal",
    literalText: (text) => escapeHtml(text),
  });
  return renderProjectedPage(
    entry,
    { ...options, ...documentOptions },
    references,
    options.lookupFor ? relatedReferenceResolver([sourceEntry], options.lookupFor) : undefined,
    subcomponents(entry, options.members ?? [], options.resolveComponent),
  );
}

/** Renders an entry after its full workspace has been projected. */
export function renderProjectedPage(
  entry: CssDocEntry,
  options: ProjectedPageOptions,
  references: ReferenceRenderContext,
  resolveRelated?: RelatedResolver,
  members: readonly Subcomponent[] = [],
): string {
  const documentOptions = resolveHtmlDocumentOptions(options);
  const targeted = resolveTargetedModifierRemarks(entry, {
    includePrivate: options.includePrivate,
  });
  const targetedSpans = targetedModifierRemarkSpans(targeted.byModifier);
  const sections = new Map<SectionKey, HtmlRenderedSection>();
  const dynamic = remarksSections(entry, targetedSpans, references, sections);
  const section = pageSection(sections);

  htmlCustomBlockSection(entry, section, references);
  htmlMemberSections(entry, section, targeted.byModifier, references);
  htmlStateSections(entry, section, references);
  htmlDeclarationSections(entry, section, references);
  htmlClosingSections(entry, options.exampleFilter, section, references, options.includePrivate);
  htmlSubcomponentSection(section, members);
  htmlRelatedSection(entry, section, references, resolveRelated);

  const parts = renderRecordSections({
    entry,
    sections,
    order: options.sectionOrder ?? defaultSectionOrder(dynamic),
    hooks: documentOptions.hooks.sections ?? [],
    references,
    language: documentOptions.language,
    themeId: documentOptions.theme.id,
  });
  const body = [
    '<a class="cssdoc-skip-link" href="#cssdoc-main">Skip to content</a>',
    `<header class="cssdoc-header">${pageIntro(entry, options.indexHref, references).join("\n")}</header>`,
    `<main class="cssdoc-main" id="cssdoc-main" tabindex="-1">\n${parts.join("\n")}\n</main>`,
  ].join("\n");
  return renderDocument(entry.name, body, documentOptions, {
    kind: "record",
    pageName: entry.name,
    baseHref: references.baseHref,
    extension: references.extension,
  });
}

/** Renders the selector and summary line below a record title. */
function headingClassLine(entry: CssDocEntry, hasSummaryBody: boolean): string[] {
  const selector = entry.className ? code(entry.className) : "";
  const summary = entry.summary && !hasSummaryBody ? renderProse(entry.summary, true) : "";
  const content = [selector, summary].filter(Boolean).join(" — ");
  return content ? [`<div>${content}</div>`] : [];
}

/** Renders a record title, release metadata, class, and summary. */
function pageHeading(entry: CssDocEntry, references: ReferenceRenderContext): string {
  const stage = entry.releaseStage
    ? ` <span class="badge cssdoc-badge">${escapeHtml(entry.releaseStage)}</span>`
    : "";
  const visibility =
    entry.visibility === "internal" ? ' <span class="badge cssdoc-badge">internal</span>' : "";
  const summary = entry.prose?.find((body) => body.field === "summary");
  return [
    `<h1 class="cssdoc-title">${escapeHtml(entry.name)}${stage}${visibility}</h1>`,
    ...headingClassLine(entry, Boolean(summary)),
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
function deprecatedSection(entry: CssDocEntry, references: ReferenceRenderContext): string[] {
  if (entry.deprecated === undefined) return [];
  const reason = entry.deprecated
    ? ` — ${linkedDescription(entry, entry.deprecated, references)}`
    : "";
  return [`<div class="warn cssdoc-warning"><strong>Deprecated</strong>${reason}</div>`];
}

/** Builds the record page introduction and metadata. */
function pageIntro(
  entry: CssDocEntry,
  indexHref: string | undefined,
  references: ReferenceRenderContext,
): string[] {
  return [
    ...pageIndexLink(indexHref),
    pageHeading(entry, references),
    ...deprecatedSection(entry, references),
    ...pageMeta(entry),
  ];
}
