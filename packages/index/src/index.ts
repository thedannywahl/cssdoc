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
 * @module \@cssdoc/index
 */
export { sourcePositionAt } from "./authored.ts";
export { memberKey } from "./member-key.ts";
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
  resolveScopeMemberReference,
  resolveSelectorMemberReference,
  resolveSupportsMemberReference,
  normalizeSelectorMemberSubject,
  resolveTargetedModifierRemarks,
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
