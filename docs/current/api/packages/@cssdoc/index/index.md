# @cssdoc/index

`@cssdoc/index` — a queryable semantic index over the `@cssdoc/core` model, plus the two
cross-cutting concerns every downstream tool shares: a host-agnostic usage abstraction (so
HTML, JSX, template literals, and CSS selectors all feed the same providers) and optional source
spans (so diagnostics, hover ranges, and go-to-definition can point back into the CSS).

`@cssdoc/core` stays position-free; the spans are built here, in a dedicated PostCSS pass, and
carried alongside the model. Build with [createIndex](../cssdoc/functions/createIndex.md) (from CSS, with spans) or
[indexFromEntries](../cssdoc/functions/indexFromEntries.md) (from a model snapshot, without spans).

Record boundaries follow the core parser; ordinary block comments don't open records.
`sourcePositionAt` maps UTF-16 offsets in source-preserved text to one-based positions, preserving
LF, CRLF, and CR handling.

## Reference resolution

`resolveRecordReference` resolves the record portion across explicitly supplied workspace or
provider indexes. Supply portable source keys and scope completeness; results distinguish
missing, ambiguous, and unavailable lookups. Source-qualified lookups are unavailable if an
otherwise matching input lacks a source key. When an explicitly supplied provider map lacks an ID,
the unavailable result carries `reason: "unknown-provider"` and `providerId`; an omitted map
leaves provider configuration unknown. Member resolution is separate.
`resolveMembershipGraph` combines parent and child claims under a conflict policy, retaining
their source spans and unresolved outcomes. Its results are authoring data, not public output.

`resolveNamedMemberReference` resolves `csspart`, `slot`, `property`, `token`, `function`,
`keyframes`, and `layer` members. Set `membersComplete` only when every occurrence is available.
If the model collapses duplicates, provide `namedMemberOccurrences` keyed by `RecordInfo`,
including an empty list for records with no named surfaces. Occurrences may include spans; a
missing map entry or incomplete source produces an unavailable result.

`resolveSelectorMemberReference` resolves modifier, part, wrapper, state, and pseudo-element
subjects from explicit `selectorMemberOccurrences`. Set `selectorMembersComplete` only when
the map preserves every occurrence. Namespaced type selectors and unsupported parser forms
produce an unavailable result. Neither resolver collects occurrences automatically.

`resolveScopeMemberReference` uses source-backed `@scope` occurrences, including nested scopes
and spans. Model-only indexes and custom dialect parsers return unavailable. The media and
container resolvers similarly use source-backed query occurrences and compare CSS numbers
without losing decimal precision. Container names retain case; numeric spellings that change
integer token types and comparisons of different opaque `style()` values return unavailable.
The supports resolver handles declaration conditions and supported `selector()` functions,
preserving value case and integer token types. Unsupported syntax or interpretation-sensitive
comparisons return unavailable.

## Public projection

`projectPrivateLinksInLookup` preserves labels as literal fragments and reports unavailable
targets. `projectPublicModel` projects model prose, turning missing, ambiguous, and unavailable
references into literal labels. Its strings are plain model text, not Markdown-safe output;
renderers must escape literal fragments.

`projectPublicSnapshot` wraps projection for a closed model snapshot, retaining private targets
in the default lookup. It accepts renderer `literalText` encoding and bypasses projection only
when `includePrivate` is requested. Supply `lookupFor` when the snapshot isn't the original
complete scope. Public emitters project private content by default.

`resolveSnapshotProseLinks` attaches authoring link resolutions without removing private content;
it preserves existing resolutions and accepts `lookupFor` for differing original scopes.
`renderReference` maps a projected link to a safe record-page or URL destination, returning a
plain label if unavailable or unsafe. Renderers must escape labels and URLs. Member references
currently link to their owning record's page.

The Node-only `@cssdoc/index/output` entry exports `preflightOutputDestinations` for filesystem
emitters. It checks paths and collisions without modifying output files; the main entry remains
host-agnostic.

## Example

```ts
import { createIndex } from "@cssdoc/index";

const index = createIndex(css, { file: "components.css" });
index.componentForClass(".button");
index.isModifier(".button", "-color-x");
index.deprecationOf(".button", "-old");
index.location("button", "modifier:-color-secondary");
```

## References

### AuthoredDocTag

Re-exports [AuthoredDocTag](../cssdoc/interfaces/AuthoredDocTag.md)

***

### canonicalSectionKey

Re-exports [canonicalSectionKey](../cssdoc/functions/canonicalSectionKey.md)

***

### ClassUsage

Re-exports [ClassUsage](../cssdoc/interfaces/ClassUsage.md)

***

### ContainerMemberCandidate

Re-exports [ContainerMemberCandidate](../cssdoc/interfaces/ContainerMemberCandidate.md)

***

### ContainerMemberResolution

Re-exports [ContainerMemberResolution](../cssdoc/type-aliases/ContainerMemberResolution.md)

***

### ContainerOccurrence

Re-exports [ContainerOccurrence](../cssdoc/interfaces/ContainerOccurrence.md)

***

### createIndex

Re-exports [createIndex](../cssdoc/functions/createIndex.md)

***

### CssDocIndex

Re-exports [CssDocIndex](../cssdoc/classes/CssDocIndex.md)

***

### CssDocManifest

Re-exports [CssDocManifest](../cssdoc/interfaces/CssDocManifest.md)

***

### cssValueSites

Re-exports [cssValueSites](../cssdoc/functions/cssValueSites.md)

***

### CssValueSites

Re-exports [CssValueSites](../cssdoc/interfaces/CssValueSites.md)

***

### DEFAULT\_SECTION\_ORDER

Re-exports [DEFAULT_SECTION_ORDER](../cssdoc/variables/DEFAULT_SECTION_ORDER.md)

***

### defaultSectionOrder

Re-exports [defaultSectionOrder](../cssdoc/functions/defaultSectionOrder.md)

***

### entriesForProject

Re-exports [entriesForProject](../cssdoc/functions/entriesForProject.md)

***

### EntryLinkDiagnostic

Re-exports [EntryLinkDiagnostic](../cssdoc/interfaces/EntryLinkDiagnostic.md)

***

### formatModifierRelationship

Re-exports [formatModifierRelationship](../cssdoc/functions/formatModifierRelationship.md)

***

### indexFromEntries

Re-exports [indexFromEntries](../cssdoc/functions/indexFromEntries.md)

***

### InheritanceResolution

Re-exports [InheritanceResolution](../cssdoc/type-aliases/InheritanceResolution.md)

***

### InvalidProseLink

Re-exports [InvalidProseLink](../cssdoc/interfaces/InvalidProseLink.md)

***

### linkedMarkdownDescription

Re-exports [linkedMarkdownDescription](../cssdoc/functions/linkedMarkdownDescription.md)

***

### linkedProseBody

Re-exports [linkedProseBody](../cssdoc/functions/linkedProseBody.md)

***

### Location

Re-exports [Location](../cssdoc/interfaces/Location.md)

***

### mapProseReferences

Re-exports [mapProseReferences](../cssdoc/functions/mapProseReferences.md)

***

### markdownReference

Re-exports [markdownReference](../cssdoc/functions/markdownReference.md)

***

### MediaMemberCandidate

Re-exports [MediaMemberCandidate](../cssdoc/interfaces/MediaMemberCandidate.md)

***

### MediaMemberResolution

Re-exports [MediaMemberResolution](../cssdoc/type-aliases/MediaMemberResolution.md)

***

### MediaOccurrence

Re-exports [MediaOccurrence](../cssdoc/interfaces/MediaOccurrence.md)

***

### memberKey

Re-exports [memberKey](../cssdoc/functions/memberKey.md)

***

### MemberKind

Re-exports [MemberKind](../cssdoc/type-aliases/MemberKind.md)

***

### MembershipClaim

Re-exports [MembershipClaim](../cssdoc/interfaces/MembershipClaim.md)

***

### MembershipPolicy

Re-exports [MembershipPolicy](../cssdoc/interfaces/MembershipPolicy.md)

***

### MembershipResolution

Re-exports [MembershipResolution](../cssdoc/type-aliases/MembershipResolution.md)

***

### mergeProjectInheritance

Re-exports [mergeProjectInheritance](../cssdoc/functions/mergeProjectInheritance.md)

***

### NamedMemberCandidate

Re-exports [NamedMemberCandidate](../cssdoc/interfaces/NamedMemberCandidate.md)

***

### NamedMemberOccurrence

Re-exports [NamedMemberOccurrence](../cssdoc/type-aliases/NamedMemberOccurrence.md)

***

### NamedMemberResolution

Re-exports [NamedMemberResolution](../cssdoc/type-aliases/NamedMemberResolution.md)

***

### normalizeCssPropertyValue

Re-exports [normalizeCssPropertyValue](../cssdoc/functions/normalizeCssPropertyValue.md)

***

### normalizeSelectorMemberSubject

Re-exports [normalizeSelectorMemberSubject](../cssdoc/functions/normalizeSelectorMemberSubject.md)

***

### Position

Re-exports [Position](../cssdoc/interfaces/Position.md)

***

### projectPrivateLinksInLookup

Re-exports [projectPrivateLinksInLookup](../cssdoc/functions/projectPrivateLinksInLookup.md)

***

### projectPublicInput

Re-exports [projectPublicInput](../cssdoc/functions/projectPublicInput.md)

***

### projectPublicModel

Re-exports [projectPublicModel](../cssdoc/functions/projectPublicModel.md)

***

### projectPublicSnapshot

Re-exports [projectPublicSnapshot](../cssdoc/functions/projectPublicSnapshot.md)

***

### projectRenderSnapshot

Re-exports [projectRenderSnapshot](../cssdoc/functions/projectRenderSnapshot.md)

***

### projectResolvedProse

Re-exports [projectResolvedProse](../cssdoc/functions/projectResolvedProse.md)

***

### PropertyAssignment

Re-exports [PropertyAssignment](../cssdoc/interfaces/PropertyAssignment.md)

***

### PropertyUsage

Re-exports [PropertyUsage](../cssdoc/interfaces/PropertyUsage.md)

***

### PublicModelOptions

Re-exports [PublicModelOptions](../cssdoc/interfaces/PublicModelOptions.md)

***

### PublicProseContext

Re-exports [PublicProseContext](../cssdoc/interfaces/PublicProseContext.md)

***

### RecordInfo

Re-exports [RecordInfo](../cssdoc/interfaces/RecordInfo.md)

***

### RecordReferenceResolution

Re-exports [RecordReferenceResolution](../cssdoc/type-aliases/RecordReferenceResolution.md)

***

### ReferenceCandidate

Re-exports [ReferenceCandidate](../cssdoc/interfaces/ReferenceCandidate.md)

***

### ReferenceLookup

Re-exports [ReferenceLookup](../cssdoc/interfaces/ReferenceLookup.md)

***

### ReferenceLookupScope

Re-exports [ReferenceLookupScope](../cssdoc/interfaces/ReferenceLookupScope.md)

***

### ReferenceRenderContext

Re-exports [ReferenceRenderContext](../cssdoc/interfaces/ReferenceRenderContext.md)

***

### ReferenceSource

Re-exports [ReferenceSource](../cssdoc/interfaces/ReferenceSource.md)

***

### referenceVisibility

Re-exports [referenceVisibility](../cssdoc/functions/referenceVisibility.md)

***

### relatedReferenceResolver

Re-exports [relatedReferenceResolver](../cssdoc/functions/relatedReferenceResolver.md)

***

### remarkSectionTitle

Re-exports [remarkSectionTitle](../cssdoc/functions/remarkSectionTitle.md)

***

### RenderedReference

Re-exports [RenderedReference](../cssdoc/interfaces/RenderedReference.md)

***

### renderReference

Re-exports [renderReference](../cssdoc/functions/renderReference.md)

***

### replaceReferenceSource

Re-exports [replaceReferenceSource](../cssdoc/functions/replaceReferenceSource.md)

***

### resolveContainerMemberReference

Re-exports [resolveContainerMemberReference](../cssdoc/functions/resolveContainerMemberReference.md)

***

### resolvedMembers

Re-exports [resolvedMembers](../cssdoc/functions/resolvedMembers.md)

***

### ResolvedProject

Re-exports [ResolvedProject](../cssdoc/interfaces/ResolvedProject.md)

***

### ResolvedProseLink

Re-exports [ResolvedProseLink](../cssdoc/type-aliases/ResolvedProseLink.md)

***

### resolveEntryProseLinks

Re-exports [resolveEntryProseLinks](../cssdoc/functions/resolveEntryProseLinks.md)

***

### resolveInheritanceGraph

Re-exports [resolveInheritanceGraph](../cssdoc/functions/resolveInheritanceGraph.md)

***

### resolveMediaMemberReference

Re-exports [resolveMediaMemberReference](../cssdoc/functions/resolveMediaMemberReference.md)

***

### resolveMembershipEntries

Re-exports [resolveMembershipEntries](../cssdoc/functions/resolveMembershipEntries.md)

***

### resolveMembershipGraph

Re-exports [resolveMembershipGraph](../cssdoc/functions/resolveMembershipGraph.md)

***

### resolveNamedMemberReference

Re-exports [resolveNamedMemberReference](../cssdoc/functions/resolveNamedMemberReference.md)

***

### resolveProseLinks

Re-exports [resolveProseLinks](../cssdoc/functions/resolveProseLinks.md)

***

### resolveRecordReference

Re-exports [resolveRecordReference](../cssdoc/functions/resolveRecordReference.md)

***

### resolveScopeMemberReference

Re-exports [resolveScopeMemberReference](../cssdoc/functions/resolveScopeMemberReference.md)

***

### resolveSelectorMemberReference

Re-exports [resolveSelectorMemberReference](../cssdoc/functions/resolveSelectorMemberReference.md)

***

### resolveSnapshotProseLinks

Re-exports [resolveSnapshotProseLinks](../cssdoc/functions/resolveSnapshotProseLinks.md)

***

### resolveSupportsMemberReference

Re-exports [resolveSupportsMemberReference](../cssdoc/functions/resolveSupportsMemberReference.md)

***

### resolveTargetedModifierRemarks

Re-exports [resolveTargetedModifierRemarks](../cssdoc/functions/resolveTargetedModifierRemarks.md)

***

### ScopeMemberCandidate

Re-exports [ScopeMemberCandidate](../cssdoc/interfaces/ScopeMemberCandidate.md)

***

### ScopeMemberResolution

Re-exports [ScopeMemberResolution](../cssdoc/type-aliases/ScopeMemberResolution.md)

***

### ScopeOccurrence

Re-exports [ScopeOccurrence](../cssdoc/interfaces/ScopeOccurrence.md)

***

### SectionKey

Re-exports [SectionKey](../cssdoc/type-aliases/SectionKey.md)

***

### SelectorMemberCandidate

Re-exports [SelectorMemberCandidate](../cssdoc/interfaces/SelectorMemberCandidate.md)

***

### SelectorMemberOccurrence

Re-exports [SelectorMemberOccurrence](../cssdoc/interfaces/SelectorMemberOccurrence.md)

***

### SelectorMemberResolution

Re-exports [SelectorMemberResolution](../cssdoc/type-aliases/SelectorMemberResolution.md)

***

### SelectorMemberSubjectKey

Re-exports [SelectorMemberSubjectKey](../cssdoc/type-aliases/SelectorMemberSubjectKey.md)

***

### sourcePositionAt

Re-exports [sourcePositionAt](../cssdoc/functions/sourcePositionAt.md)

***

### SourceSpan

Re-exports [SourceSpan](../cssdoc/interfaces/SourceSpan.md)

***

### structureComponents

Re-exports [structureComponents](../cssdoc/functions/structureComponents.md)

***

### SupportsMemberCandidate

Re-exports [SupportsMemberCandidate](../cssdoc/interfaces/SupportsMemberCandidate.md)

***

### SupportsMemberResolution

Re-exports [SupportsMemberResolution](../cssdoc/type-aliases/SupportsMemberResolution.md)

***

### SupportsOccurrence

Re-exports [SupportsOccurrence](../cssdoc/interfaces/SupportsOccurrence.md)

***

### TargetedModifierRemark

Re-exports [TargetedModifierRemark](../cssdoc/interfaces/TargetedModifierRemark.md)

***

### TargetedModifierRemarks

Re-exports [TargetedModifierRemarks](../cssdoc/interfaces/TargetedModifierRemarks.md)

***

### targetedModifierRemarkSpans

Re-exports [targetedModifierRemarkSpans](../cssdoc/functions/targetedModifierRemarkSpans.md)

***

### unresolvedMemberNames

Re-exports [unresolvedMemberNames](../cssdoc/functions/unresolvedMemberNames.md)

***

### validateSelectorMemberSubject

Re-exports [validateSelectorMemberSubject](../cssdoc/functions/validateSelectorMemberSubject.md)
