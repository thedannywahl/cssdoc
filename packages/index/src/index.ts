/**
 * `@cssdoc/index` — a queryable semantic index over the `@cssdoc/core` model, plus the two
 * cross-cutting concerns every downstream tool shares: a host-agnostic usage abstraction (so
 * HTML, JSX, template literals, and CSS selectors all feed the same providers) and optional source
 * spans (so diagnostics, hover ranges, and go-to-definition can point back into the CSS).
 *
 * `@cssdoc/core` stays position-free; the spans are built here, in a dedicated PostCSS pass, and
 * carried alongside the model. Build with {@link createIndex} (from CSS, with spans) or
 * {@link indexFromEntries} (from a model snapshot, without spans).
 *
 * Record boundaries follow the core parser; ordinary block comments don't open records.
 * `sourcePositionAt` maps UTF-16 offsets in source-preserved text to one-based positions, preserving
 * LF, CRLF, and CR handling.
 *
 * ## Reference resolution
 *
 * `resolveRecordReference` resolves the record portion across explicitly supplied workspace or
 * provider indexes. Supply portable source keys and scope completeness; results distinguish
 * missing, ambiguous, and unavailable lookups. Source-qualified lookups are unavailable if an
 * otherwise matching input lacks a source key. When an explicitly supplied provider map lacks an ID,
 * the unavailable result carries `reason: "unknown-provider"` and `providerId`; an omitted map
 * leaves provider configuration unknown. Member resolution is separate.
 * `resolveMembershipGraph` combines parent and child claims under a conflict policy, retaining
 * their source spans and unresolved outcomes. Its results are authoring data, not public output.
 *
 * `resolveNamedMemberReference` resolves `csspart`, `slot`, `property`, `token`, `function`,
 * `keyframes`, and `layer` members. Set `membersComplete` only when every occurrence is available.
 * If the model collapses duplicates, provide `namedMemberOccurrences` keyed by `RecordInfo`,
 * including an empty list for records with no named surfaces. Occurrences may include spans; a
 * missing map entry or incomplete source produces an unavailable result.
 *
 * `resolveSelectorMemberReference` resolves modifier, part, wrapper, state, and pseudo-element
 * subjects from explicit `selectorMemberOccurrences`. Set `selectorMembersComplete` only when
 * the map preserves every occurrence. Namespaced type selectors and unsupported parser forms
 * produce an unavailable result. Neither resolver collects occurrences automatically.
 *
 * `resolveScopeMemberReference` uses source-backed `@scope` occurrences, including nested scopes
 * and spans. Model-only indexes and custom dialect parsers return unavailable. The media and
 * container resolvers similarly use source-backed query occurrences and compare CSS numbers
 * without losing decimal precision. Container names retain case; numeric spellings that change
 * integer token types and comparisons of different opaque `style()` values return unavailable.
 * The supports resolver handles declaration conditions and supported `selector()` functions,
 * preserving value case and integer token types. Unsupported syntax or interpretation-sensitive
 * comparisons return unavailable.
 *
 * ## Public projection
 *
 * `projectPrivateLinksInLookup` preserves labels as literal fragments and reports unavailable
 * targets. `projectPublicModel` projects model prose, turning missing, ambiguous, and unavailable
 * references into literal labels. Its strings are plain model text, not Markdown-safe output;
 * renderers must escape literal fragments.
 *
 * `projectPublicSnapshot` wraps projection for a closed model snapshot, retaining private targets
 * in the default lookup. It accepts renderer `literalText` encoding and bypasses projection only
 * when `includePrivate` is requested. Supply `lookupFor` when the snapshot isn't the original
 * complete scope. Public emitters project private content by default.
 *
 * `resolveSnapshotProseLinks` attaches authoring link resolutions without removing private content;
 * it preserves existing resolutions and accepts `lookupFor` for differing original scopes.
 * `renderReference` maps a projected link to a safe record-page or URL destination, returning a
 * plain label if unavailable or unsafe. Renderers must escape labels and URLs. Member references
 * currently link to their owning record's page.
 *
 * The Node-only `@cssdoc/index/output` entry exports `preflightOutputDestinations` for filesystem
 * emitters. It checks paths and collisions without modifying output files; the main entry remains
 * host-agnostic.
 *
 * @example
 * ```ts
 * import { createIndex } from "@cssdoc/index";
 *
 * const index = createIndex(css, { file: "components.css" });
 * index.componentForClass(".button");
 * index.isModifier(".button", "-color-x");
 * index.deprecationOf(".button", "-old");
 * index.location("button", "modifier:-color-secondary");
 * ```
 *
 * @module \@cssdoc/index
 */
export { sourcePositionAt } from "./authored.ts";
export {
  memberKey,
  partModifierMemberKey,
  partPseudoMemberKey,
  partStateMemberKey,
} from "./member-key.ts";
export {
  formatPartModifierLabel,
  formatPartPseudoLabel,
  formatPartPseudoRows,
  formatPartStateLabel,
  formatPartSurfaceRows,
} from "./surface-display.ts";
export { cssValueSites, normalizeCssPropertyValue } from "./values.ts";
export type {
  Position,
  SourceSpan,
  AuthoredDocTag,
  Location,
  ScopeOccurrence,
  MediaOccurrence,
  ContainerOccurrence,
  SupportsOccurrence,
  ClassUsage,
  PropertyUsage,
  PropertyAssignment,
  DynamicPropertyAssignment,
  DynamicDeclaration,
  CssValueSites,
  MemberKind,
  RecordInfo,
  CssDocManifest,
} from "./model-types.ts";
export {
  formatModifierRelationship,
  resolveContainerMemberReference,
  resolveNamedMemberReference,
  resolveMediaMemberReference,
  resolveRecordReference,
  replaceReferenceSource,
  resolveScopeMemberReference,
  resolveSelectorMemberReference,
  resolveSupportsMemberReference,
  normalizeSelectorMemberSubject,
  resolveTargetedModifierRemarks,
  partModifierRemarks,
  targetedModifierRemarkSpans,
  validateSelectorMemberSubject,
} from "./reference.ts";
export type { TargetedModifierRemark, TargetedModifierRemarks } from "./reference.ts";
export { mergeProjectInheritance, resolveInheritanceGraph } from "./inheritance.ts";
export type { InheritanceResolution } from "./inheritance.ts";
export {
  projectPrivateLinksInLookup,
  projectResolvedProse,
  referenceVisibility,
  resolveEntryProseLinks,
  resolveProseLinks,
} from "./prose-projection.ts";
export type {
  EntryLinkDiagnostic,
  InvalidProseLink,
  ResolvedProseLink,
} from "./prose-projection.ts";
export {
  linkedProseBody,
  linkedMarkdownDescription,
  mapProseReferences,
  markdownReference,
  renderReference,
} from "./render-reference.ts";
export type { ReferenceRenderContext, RenderedReference } from "./render-reference.ts";
export { entriesForProject, projectPublicModel } from "./public-model.ts";
export type { PublicModelOptions, PublicProseContext, ResolvedProject } from "./public-model.ts";

export {
  projectPublicSnapshot,
  resolveSnapshotProseLinks,
  projectRenderSnapshot,
  projectPublicInput,
} from "./projection.ts";
export { CssDocIndex, indexFromEntries, createIndex } from "./index-model.ts";

export type {
  ContainerMemberCandidate,
  ContainerMemberResolution,
  NamedMemberCandidate,
  NamedMemberOccurrence,
  NamedMemberResolution,
  MediaMemberCandidate,
  MediaMemberResolution,
  RecordReferenceResolution,
  ReferenceCandidate,
  ReferenceLookup,
  ReferenceLookupScope,
  ReferenceSource,
  ScopeMemberCandidate,
  ScopeMemberResolution,
  SelectorMemberCandidate,
  SelectorMemberOccurrence,
  SelectorMemberResolution,
  SelectorMemberSubjectKey,
  SupportsMemberCandidate,
  SupportsMemberResolution,
} from "./reference.ts";
export {
  canonicalSectionKey,
  defaultSectionOrder,
  DEFAULT_SECTION_ORDER,
  remarkSectionTitle,
} from "./sections.ts";
export type { SectionKey } from "./sections.ts";
export { customBlockDisplay, type CustomBlockDisplay } from "./custom-block-display.ts";
export { relatedReferenceResolver } from "./related-reference.ts";
export { resolveMembershipEntries, resolveMembershipGraph } from "./membership.ts";
export type { MembershipClaim, MembershipPolicy, MembershipResolution } from "./membership.ts";
export { resolvedMembers, structureComponents, unresolvedMemberNames } from "./subcomponents.ts";
export { resolveTemplateImports } from "./template-imports.ts";
export {
  withImportedSelectorContexts,
  withImportedSelectorContextsBySource,
} from "./template-contexts.ts";
export type { TemplateContextSource } from "./template-contexts.ts";
export { withTemplateCompositions } from "./template-compositions.ts";
export type { TemplateCompositionSource } from "./template-compositions.ts";
export type {
  TemplateImportResolution,
  TemplateLocalComposition,
  TemplateModuleExport,
  TemplateModuleImport,
  TemplateModuleResolver,
  TemplateModuleSource,
} from "./template-imports.ts";
