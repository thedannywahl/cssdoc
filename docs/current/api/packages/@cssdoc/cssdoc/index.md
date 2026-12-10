# @cssdoc/cssdoc

`@cssdoc/cssdoc` — the programmatic API in a single install. This umbrella package re-exports the three
browser-safe building blocks so you can `import { parseCssDocs, createIndex, lintModel } from "@cssdoc/cssdoc"`
instead of wiring up the scoped packages yourself:

- [@cssdoc/core](https://cssdoc.dev) — parse doc-comments + the CSS AST into a model.
- [@cssdoc/index](https://cssdoc.dev) — build a queryable index with source spans.
- [@cssdoc/providers](https://cssdoc.dev) — lint, complete, hover, and go-to-definition.

Loading `cssdoc.json` files is Node-only, so it stays in its own package — add `@cssdoc/config`
alongside this one when you need it.

## Example

```ts
import { parseCssDocs, createIndex, lintModel } from "@cssdoc/cssdoc";

const model = parseCssDocs(css);
const findings = lintModel(createIndex(css));
```

## Classes

- [CssDocIndex](classes/CssDocIndex.md)

## Interfaces

- [AuthoredDocTag](interfaces/AuthoredDocTag.md)
- [ClassUsage](interfaces/ClassUsage.md)
- [Completion](interfaces/Completion.md)
- [ContainerMemberCandidate](interfaces/ContainerMemberCandidate.md)
- [ContainerOccurrence](interfaces/ContainerOccurrence.md)
- [CssDocManifest](interfaces/CssDocManifest.md)
- [CssValueSites](interfaces/CssValueSites.md)
- [CustomPropertyReferenceSite](interfaces/CustomPropertyReferenceSite.md)
- [Diagnostic](interfaces/Diagnostic.md)
- [DiagnosticFix](interfaces/DiagnosticFix.md)
- [DirectiveHighlight](interfaces/DirectiveHighlight.md)
- [DirectiveTagCompletion](interfaces/DirectiveTagCompletion.md)
- [EntryLinkDiagnostic](interfaces/EntryLinkDiagnostic.md)
- [Hover](interfaces/Hover.md)
- [HoverReferenceContext](interfaces/HoverReferenceContext.md)
- [InvalidProseLink](interfaces/InvalidProseLink.md)
- [Location](interfaces/Location.md)
- [MediaMemberCandidate](interfaces/MediaMemberCandidate.md)
- [MediaOccurrence](interfaces/MediaOccurrence.md)
- [MembershipClaim](interfaces/MembershipClaim.md)
- [MembershipPolicy](interfaces/MembershipPolicy.md)
- [NamedMemberCandidate](interfaces/NamedMemberCandidate.md)
- [NamingRules](interfaces/NamingRules.md)
- [Position](interfaces/Position.md)
- [PropertyAssignment](interfaces/PropertyAssignment.md)
- [PropertyUsage](interfaces/PropertyUsage.md)
- [PublicModelOptions](interfaces/PublicModelOptions.md)
- [PublicProseContext](interfaces/PublicProseContext.md)
- [RecordInfo](interfaces/RecordInfo.md)
- [ReferenceCandidate](interfaces/ReferenceCandidate.md)
- [ReferenceLookup](interfaces/ReferenceLookup.md)
- [ReferenceLookupScope](interfaces/ReferenceLookupScope.md)
- [ReferenceRenderContext](interfaces/ReferenceRenderContext.md)
- [ReferenceSource](interfaces/ReferenceSource.md)
- [RenderedReference](interfaces/RenderedReference.md)
- [ResolvedNaming](interfaces/ResolvedNaming.md)
- [ResolvedProject](interfaces/ResolvedProject.md)
- [ResolvedRuleOptions](interfaces/ResolvedRuleOptions.md)
- [RuleOptions](interfaces/RuleOptions.md)
- [ScopeMemberCandidate](interfaces/ScopeMemberCandidate.md)
- [ScopeOccurrence](interfaces/ScopeOccurrence.md)
- [SelectorMemberCandidate](interfaces/SelectorMemberCandidate.md)
- [SelectorMemberOccurrence](interfaces/SelectorMemberOccurrence.md)
- [SinceFormatPattern](interfaces/SinceFormatPattern.md)
- [SourceSpan](interfaces/SourceSpan.md)
- [SupportsMemberCandidate](interfaces/SupportsMemberCandidate.md)
- [SupportsOccurrence](interfaces/SupportsOccurrence.md)
- [SyntaxMatch](interfaces/SyntaxMatch.md)
- [TargetedModifierRemark](interfaces/TargetedModifierRemark.md)
- [TargetedModifierRemarks](interfaces/TargetedModifierRemarks.md)
- [TextEdit](interfaces/TextEdit.md)
- [UsageOptions](interfaces/UsageOptions.md)

## Type Aliases

- [CompletionKind](type-aliases/CompletionKind.md)
- [ContainerMemberResolution](type-aliases/ContainerMemberResolution.md)
- [HoverDetail](type-aliases/HoverDetail.md)
- [HoverPresentation](type-aliases/HoverPresentation.md)
- [HoverSectionKey](type-aliases/HoverSectionKey.md)
- [HoverSectionMode](type-aliases/HoverSectionMode.md)
- [HoverSectionOrder](type-aliases/HoverSectionOrder.md)
- [HoverSections](type-aliases/HoverSections.md)
- [InheritanceResolution](type-aliases/InheritanceResolution.md)
- [MediaMemberResolution](type-aliases/MediaMemberResolution.md)
- [MemberKind](type-aliases/MemberKind.md)
- [MembershipResolution](type-aliases/MembershipResolution.md)
- [NameCase](type-aliases/NameCase.md)
- [NamedMemberOccurrence](type-aliases/NamedMemberOccurrence.md)
- [NamedMemberResolution](type-aliases/NamedMemberResolution.md)
- [RecordReferenceResolution](type-aliases/RecordReferenceResolution.md)
- [ResolvedProseLink](type-aliases/ResolvedProseLink.md)
- [RuleSeverities](type-aliases/RuleSeverities.md)
- [RuleSeveritiesByTag](type-aliases/RuleSeveritiesByTag.md)
- [ScopeMemberResolution](type-aliases/ScopeMemberResolution.md)
- [SectionKey](type-aliases/SectionKey.md)
- [SelectorMemberResolution](type-aliases/SelectorMemberResolution.md)
- [SelectorMemberSubjectKey](type-aliases/SelectorMemberSubjectKey.md)
- [Severity](type-aliases/Severity.md)
- [SinceFormat](type-aliases/SinceFormat.md)
- [SupportsMemberResolution](type-aliases/SupportsMemberResolution.md)

## Variables

- [cssPart](variables/cssPart.md)
- [customProperty](variables/customProperty.md)
- [DEFAULT\_RULE\_OPTIONS](variables/DEFAULT_RULE_OPTIONS.md)
- [DEFAULT\_RULE\_SEVERITIES](variables/DEFAULT_RULE_SEVERITIES.md)
- [DEFAULT\_SECTION\_ORDER](variables/DEFAULT_SECTION_ORDER.md)
- [func](variables/func.md)
- [HOVER\_SECTION\_KEYS](variables/HOVER_SECTION_KEYS.md)
- [modifier](variables/modifier.md)
- [NAME\_CASE\_PRESETS](variables/NAME_CASE_PRESETS.md)
- [part](variables/part.md)
- [record](variables/record.md)
- [selectorDefines](variables/selectorDefines.md)

## Functions

- [applyDirectives](functions/applyDirectives.md)
- [canonicalSectionKey](functions/canonicalSectionKey.md)
- [checkClassUsage](functions/checkClassUsage.md)
- [checkPropertyAssignments](functions/checkPropertyAssignments.md)
- [checkPropertyUsage](functions/checkPropertyUsage.md)
- [completeClasses](functions/completeClasses.md)
- [completeCustomProperties](functions/completeCustomProperties.md)
- [completeDirectiveTags](functions/completeDirectiveTags.md)
- [completeFunctions](functions/completeFunctions.md)
- [createIndex](functions/createIndex.md)
- [cssValueSites](functions/cssValueSites.md)
- [customPropertyReferenceSites](functions/customPropertyReferenceSites.md)
- [defaultSectionOrder](functions/defaultSectionOrder.md)
- [definitionForClass](functions/definitionForClass.md)
- [definitionForCustomProperty](functions/definitionForCustomProperty.md)
- [definitionForFunction](functions/definitionForFunction.md)
- [elementUsage](functions/elementUsage.md)
- [entriesForProject](functions/entriesForProject.md)
- [formatModifierRelationship](functions/formatModifierRelationship.md)
- [hasExplicitRuleSeverity](functions/hasExplicitRuleSeverity.md)
- [highlightDirectives](functions/highlightDirectives.md)
- [hoverForClass](functions/hoverForClass.md)
- [hoverForCustomProperty](functions/hoverForCustomProperty.md)
- [hoverForFunction](functions/hoverForFunction.md)
- [indexFromEntries](functions/indexFromEntries.md)
- [linkedMarkdownDescription](functions/linkedMarkdownDescription.md)
- [linkedProseBody](functions/linkedProseBody.md)
- [linkSyntax](functions/linkSyntax.md)
- [lintModel](functions/lintModel.md)
- [mapProseReferences](functions/mapProseReferences.md)
- [markdownReference](functions/markdownReference.md)
- [matchesSyntax](functions/matchesSyntax.md)
- [mdnUrlForType](functions/mdnUrlForType.md)
- [memberKey](functions/memberKey.md)
- [mergeProjectInheritance](functions/mergeProjectInheritance.md)
- [normalizeCssPropertyValue](functions/normalizeCssPropertyValue.md)
- [normalizeSelectorMemberSubject](functions/normalizeSelectorMemberSubject.md)
- [parseDirectives](functions/parseDirectives.md)
- [partUsage](functions/partUsage.md)
- [projectPrivateLinksInLookup](functions/projectPrivateLinksInLookup.md)
- [projectPublicInput](functions/projectPublicInput.md)
- [projectPublicModel](functions/projectPublicModel.md)
- [projectPublicSnapshot](functions/projectPublicSnapshot.md)
- [projectRenderSnapshot](functions/projectRenderSnapshot.md)
- [projectResolvedProse](functions/projectResolvedProse.md)
- [referenceVisibility](functions/referenceVisibility.md)
- [relatedReferenceResolver](functions/relatedReferenceResolver.md)
- [releaseStageCompletions](functions/releaseStageCompletions.md)
- [remarkSectionTitle](functions/remarkSectionTitle.md)
- [renderReference](functions/renderReference.md)
- [replaceReferenceSource](functions/replaceReferenceSource.md)
- [resolveContainerMemberReference](functions/resolveContainerMemberReference.md)
- [resolvedMembers](functions/resolvedMembers.md)
- [resolveEntryProseLinks](functions/resolveEntryProseLinks.md)
- [resolveInheritanceGraph](functions/resolveInheritanceGraph.md)
- [resolveMediaMemberReference](functions/resolveMediaMemberReference.md)
- [resolveMembershipEntries](functions/resolveMembershipEntries.md)
- [resolveMembershipGraph](functions/resolveMembershipGraph.md)
- [resolveNamedMemberReference](functions/resolveNamedMemberReference.md)
- [resolveNaming](functions/resolveNaming.md)
- [resolveProseLinks](functions/resolveProseLinks.md)
- [resolveRecordReference](functions/resolveRecordReference.md)
- [resolveRuleOptions](functions/resolveRuleOptions.md)
- [resolveRuleSeverities](functions/resolveRuleSeverities.md)
- [resolveScopeMemberReference](functions/resolveScopeMemberReference.md)
- [resolveSelectorMemberReference](functions/resolveSelectorMemberReference.md)
- [resolveSnapshotProseLinks](functions/resolveSnapshotProseLinks.md)
- [resolveSupportsMemberReference](functions/resolveSupportsMemberReference.md)
- [resolveTargetedModifierRemarks](functions/resolveTargetedModifierRemarks.md)
- [sourcePositionAt](functions/sourcePositionAt.md)
- [stateUsage](functions/stateUsage.md)
- [structureComponents](functions/structureComponents.md)
- [targetedModifierRemarkSpans](functions/targetedModifierRemarkSpans.md)
- [unresolvedMemberNames](functions/unresolvedMemberNames.md)
- [validateRuleNames](functions/validateRuleNames.md)
- [validateSelectorMemberSubject](functions/validateSelectorMemberSubject.md)

## References

### AffectsHeader

Re-exports [AffectsHeader](../core/interfaces/AffectsHeader.md)

***

### ampStaysAtScope

Re-exports [ampStaysAtScope](../core/functions/ampStaysAtScope.md)

***

### ASPECTS

Re-exports [ASPECTS](../providers/variables/ASPECTS.md)

***

### AUTHOR\_RULE\_NAMES

Re-exports [AUTHOR_RULE_NAMES](../core/variables/AUTHOR_RULE_NAMES.md)

***

### AuthorRuleId

Re-exports [AuthorRuleId](../core/type-aliases/AuthorRuleId.md)

***

### blockSourceRange

Re-exports [blockSourceRange](../core/functions/blockSourceRange.md)

***

### buildCustomMediaDeclarations

Re-exports [buildCustomMediaDeclarations](../core/functions/buildCustomMediaDeclarations.md)

***

### BuildCustomMediaOptions

Re-exports [BuildCustomMediaOptions](../core/interfaces/BuildCustomMediaOptions.md)

***

### cardinalityIsDashed

Re-exports [cardinalityIsDashed](../core/functions/cardinalityIsDashed.md)

***

### cardinalityToken

Re-exports [cardinalityToken](../core/functions/cardinalityToken.md)

***

### CodeBoundaryState

Re-exports [CodeBoundaryState](../core/interfaces/CodeBoundaryState.md)

***

### collectDocCommentBlocks

Re-exports [collectDocCommentBlocks](../core/functions/collectDocCommentBlocks.md)

***

### compileCustomMediaDeclarations

Re-exports [compileCustomMediaDeclarations](../core/functions/compileCustomMediaDeclarations.md)

***

### CompileCustomMediaOptions

Re-exports [CompileCustomMediaOptions](../core/interfaces/CompileCustomMediaOptions.md)

***

### containsStyleRule

Re-exports [containsStyleRule](../core/functions/containsStyleRule.md)

***

### CssAnimation

Re-exports [CssAnimation](../core/interfaces/CssAnimation.md)

***

### CssCondition

Re-exports [CssCondition](../core/interfaces/CssCondition.md)

***

### CSSDOC\_HEADER\_METADATA\_PARENTS

Re-exports [CSSDOC_HEADER_METADATA_PARENTS](../core/variables/CSSDOC_HEADER_METADATA_PARENTS.md)

***

### CSSDOC\_MODEL\_SCHEMA\_VERSION

Re-exports [CSSDOC_MODEL_SCHEMA_VERSION](../core/variables/CSSDOC_MODEL_SCHEMA_VERSION.md)

***

### CssDocConfiguration

Re-exports [CssDocConfiguration](../core/classes/CssDocConfiguration.md)

***

### CssDocEntry

Re-exports [CssDocEntry](../core/interfaces/CssDocEntry.md)

***

### cssDocEntrySchema

Re-exports [cssDocEntrySchema](../core/variables/cssDocEntrySchema.md)

***

### CssDocExample

Re-exports [CssDocExample](../core/interfaces/CssDocExample.md)

***

### CssDocInlineMetadataArgument

Re-exports [CssDocInlineMetadataArgument](../core/type-aliases/CssDocInlineMetadataArgument.md)

***

### CssDocInlineMetadataOptions

Re-exports [CssDocInlineMetadataOptions](../core/interfaces/CssDocInlineMetadataOptions.md)

***

### CssDocPropertyName

Re-exports [CssDocPropertyName](../core/interfaces/CssDocPropertyName.md)

***

### CssDocProseLink

Re-exports [CssDocProseLink](../core/interfaces/CssDocProseLink.md)

***

### CssDocRecordSegment

Re-exports [CssDocRecordSegment](../core/interfaces/CssDocRecordSegment.md)

***

### CssDocReference

Re-exports [CssDocReference](../core/interfaces/CssDocReference.md)

***

### cssDocSchema

Re-exports [cssDocSchema](../core/variables/cssDocSchema.md)

***

### CssDocSyntaxKind

Re-exports [CssDocSyntaxKind](../core/type-aliases/CssDocSyntaxKind.md)

***

### CssDocTagDefinition

Re-exports [CssDocTagDefinition](../core/classes/CssDocTagDefinition.md)

***

### CssDocTagDefinitionOptions

Re-exports [CssDocTagDefinitionOptions](../core/interfaces/CssDocTagDefinitionOptions.md)

***

### CssDocText

Re-exports [CssDocText](../core/interfaces/CssDocText.md)

***

### CssElementConstraints

Re-exports [CssElementConstraints](../core/interfaces/CssElementConstraints.md)

***

### CssElementDeclaration

Re-exports [CssElementDeclaration](../core/interfaces/CssElementDeclaration.md)

***

### CssElementProfile

Re-exports [CssElementProfile](../core/interfaces/CssElementProfile.md)

***

### CssFunction

Re-exports [CssFunction](../core/interfaces/CssFunction.md)

***

### CssInheritedDescription

Re-exports [CssInheritedDescription](../core/interfaces/CssInheritedDescription.md)

***

### CssLayer

Re-exports [CssLayer](../core/interfaces/CssLayer.md)

***

### CssMembership

Re-exports [CssMembership](../core/type-aliases/CssMembership.md)

***

### CssModifier

Re-exports [CssModifier](../core/interfaces/CssModifier.md)

***

### CssParse

Re-exports [CssParse](../core/type-aliases/CssParse.md)

***

### CssPart

Re-exports [CssPart](../core/interfaces/CssPart.md)

***

### CssPropertyDeclared

Re-exports [CssPropertyDeclared](../core/interfaces/CssPropertyDeclared.md)

***

### CssRecordKind

Re-exports [CssRecordKind](../core/type-aliases/CssRecordKind.md)

***

### CssRelated

Re-exports [CssRelated](../core/interfaces/CssRelated.md)

***

### CssReleaseStage

Re-exports [CssReleaseStage](../core/type-aliases/CssReleaseStage.md)

***

### CssSlot

Re-exports [CssSlot](../core/interfaces/CssSlot.md)

***

### CssSource

Re-exports [CssSource](../core/interfaces/CssSource.md)

***

### CssState

Re-exports [CssState](../core/interfaces/CssState.md)

***

### CssTokenConsumed

Re-exports [CssTokenConsumed](../core/interfaces/CssTokenConsumed.md)

***

### CssVisibility

Re-exports [CssVisibility](../core/type-aliases/CssVisibility.md)

***

### DEFAULT\_MODIFIER\_CONVENTION

Re-exports [DEFAULT_MODIFIER_CONVENTION](../core/variables/DEFAULT_MODIFIER_CONVENTION.md)

***

### DEFAULT\_PSEUDO\_ELEMENTS

Re-exports [DEFAULT_PSEUDO_ELEMENTS](../core/variables/DEFAULT_PSEUDO_ELEMENTS.md)

***

### DEFAULT\_RELEASE\_STAGES

Re-exports [DEFAULT_RELEASE_STAGES](../core/variables/DEFAULT_RELEASE_STAGES.md)

***

### DEFAULT\_STATE\_PSEUDO\_CLASSES

Re-exports [DEFAULT_STATE_PSEUDO_CLASSES](../core/variables/DEFAULT_STATE_PSEUDO_CLASSES.md)

***

### DocCommentBlock

Re-exports [DocCommentBlock](../core/interfaces/DocCommentBlock.md)

***

### docCommentFenceRanges

Re-exports [docCommentFenceRanges](../core/functions/docCommentFenceRanges.md)

***

### DocCommentHeaderAnalysis

Re-exports [DocCommentHeaderAnalysis](../core/interfaces/DocCommentHeaderAnalysis.md)

***

### docCommentPreludeRange

Re-exports [docCommentPreludeRange](../core/functions/docCommentPreludeRange.md)

***

### DocCommentProse

Re-exports [DocCommentProse](../core/interfaces/DocCommentProse.md)

***

### DocCommentSegment

Re-exports [DocCommentSegment](../core/interfaces/DocCommentSegment.md)

***

### DocCondition

Re-exports [DocCondition](../core/interfaces/DocCondition.md)

***

### DocCssProperty

Re-exports [DocCssProperty](../core/interfaces/DocCssProperty.md)

***

### DocHighlight

Re-exports [DocHighlight](../providers/highlighting/interfaces/DocHighlight.md)

***

### DocModifier

Re-exports [DocModifier](../core/interfaces/DocModifier.md)

***

### DocScope

Re-exports [DocScope](../core/interfaces/DocScope.md)

***

### DocumentationInheritanceSettings

Re-exports [DocumentationInheritanceSettings](../core/interfaces/DocumentationInheritanceSettings.md)

***

### ExampleFilter

Re-exports [ExampleFilter](../core/interfaces/ExampleFilter.md)

***

### fenceContentOffset

Re-exports [fenceContentOffset](../core/functions/fenceContentOffset.md)

***

### fencedProseRanges

Re-exports [fencedProseRanges](../core/functions/fencedProseRanges.md)

***

### highlightDocComment

Re-exports [highlightDocComment](../providers/highlighting/functions/highlightDocComment.md)

***

### InheritancePolicy

Re-exports [InheritancePolicy](../core/type-aliases/InheritancePolicy.md)

***

### inlineCodeRanges

Re-exports [inlineCodeRanges](../core/functions/inlineCodeRanges.md)

***

### InlineCommentMode

Re-exports [InlineCommentMode](../core/type-aliases/InlineCommentMode.md)

***

### InlineLinkResult

Re-exports [InlineLinkResult](../core/type-aliases/InlineLinkResult.md)

***

### InlineTag

Re-exports [InlineTag](../core/interfaces/InlineTag.md)

***

### InlineTagCandidate

Re-exports [InlineTagCandidate](../core/interfaces/InlineTagCandidate.md)

***

### isCssDocComment

Re-exports [isCssDocComment](../core/functions/isCssDocComment.md)

***

### isCssIdentifier

Re-exports [isCssIdentifier](../core/functions/isCssIdentifier.md)

***

### isExampleHeader

Re-exports [isExampleHeader](../core/functions/isExampleHeader.md)

***

### isPortableSourceKey

Re-exports [isPortableSourceKey](../core/functions/isPortableSourceKey.md)

***

### isReservedOutputName

Re-exports [isReservedOutputName](../core/functions/isReservedOutputName.md)

***

### isStandalonePartUnion

Re-exports [isStandalonePartUnion](../core/functions/isStandalonePartUnion.md)

***

### isValidOutputDestination

Re-exports [isValidOutputDestination](../core/functions/isValidOutputDestination.md)

***

### literalMarkdownText

Re-exports [literalMarkdownText](../core/functions/literalMarkdownText.md)

***

### maskLeadingBom

Re-exports [maskLeadingBom](../core/functions/maskLeadingBom.md)

***

### mergeInheritedEntry

Re-exports [mergeInheritedEntry](../core/functions/mergeInheritedEntry.md)

***

### MermaidOptions

Re-exports [MermaidOptions](../core/interfaces/MermaidOptions.md)

***

### MODIFIER\_PRESETS

Re-exports [MODIFIER_PRESETS](../core/variables/MODIFIER_PRESETS.md)

***

### ModifierConvention

Re-exports [ModifierConvention](../core/interfaces/ModifierConvention.md)

***

### ModifierConventionInput

Re-exports [ModifierConventionInput](../core/type-aliases/ModifierConventionInput.md)

***

### ModifierHit

Re-exports [ModifierHit](../core/interfaces/ModifierHit.md)

***

### ModifierMatcher

Re-exports [ModifierMatcher](../core/classes/ModifierMatcher.md)

***

### parseAffectsHeader

Re-exports [parseAffectsHeader](../core/functions/parseAffectsHeader.md)

***

### parseCssDocPropertyName

Re-exports [parseCssDocPropertyName](../core/functions/parseCssDocPropertyName.md)

***

### parseCssDocs

Re-exports [parseCssDocs](../core/functions/parseCssDocs.md)

***

### parseCssDocsWithPartNames

Re-exports [parseCssDocsWithPartNames](../core/functions/parseCssDocsWithPartNames.md)

***

### parseCssString

Re-exports [parseCssString](../core/functions/parseCssString.md)

***

### ParsedDoc

Re-exports [ParsedDoc](../core/interfaces/ParsedDoc.md)

***

### parseDocComment

Re-exports [parseDocComment](../core/functions/parseDocComment.md)

***

### parseElementToken

Re-exports [parseElementToken](../core/functions/parseElementToken.md)

***

### parseInlineLink

Re-exports [parseInlineLink](../core/functions/parseInlineLink.md)

***

### ParseOptions

Re-exports [ParseOptions](../core/interfaces/ParseOptions.md)

***

### parseRecordReferenceList

Re-exports [parseRecordReferenceList](../core/functions/parseRecordReferenceList.md)

***

### parseReference

Re-exports [parseReference](../core/functions/parseReference.md)

***

### parseStructure

Re-exports [parseStructure](../core/functions/parseStructure.md)

***

### parseStructureRecordRef

Re-exports [parseStructureRecordRef](../core/functions/parseStructureRecordRef.md)

***

### parseStructureVariants

Re-exports [parseStructureVariants](../core/functions/parseStructureVariants.md)

***

### projectPublicEntry

Re-exports [projectPublicEntry](../core/functions/projectPublicEntry.md)

***

### projectPublicExamples

Re-exports [projectPublicExamples](../core/functions/projectPublicExamples.md)

***

### ProseMode

Re-exports [ProseMode](../core/type-aliases/ProseMode.md)

***

### ProseSettings

Re-exports [ProseSettings](../core/interfaces/ProseSettings.md)

***

### readCssPropertyDescriptors

Re-exports [readCssPropertyDescriptors](../core/functions/readCssPropertyDescriptors.md)

***

### RECORD\_TAGS

Re-exports [RECORD_TAGS](../core/variables/RECORD_TAGS.md)

***

### recordNameOf

Re-exports [recordNameOf](../core/functions/recordNameOf.md)

***

### redactSurfaceOrigins

Re-exports [redactSurfaceOrigins](../core/functions/redactSurfaceOrigins.md)

***

### ReferenceMemberKind

Re-exports [ReferenceMemberKind](../core/type-aliases/ReferenceMemberKind.md)

***

### ReferenceParseResult

Re-exports [ReferenceParseResult](../core/type-aliases/ReferenceParseResult.md)

***

### ReferenceScope

Re-exports [ReferenceScope](../core/type-aliases/ReferenceScope.md)

***

### RemarkKindSettings

Re-exports [RemarkKindSettings](../core/interfaces/RemarkKindSettings.md)

***

### RemarksSettings

Re-exports [RemarksSettings](../core/interfaces/RemarksSettings.md)

***

### RemarkVisibility

Re-exports [RemarkVisibility](../core/type-aliases/RemarkVisibility.md)

***

### resolveEntryDestination

Re-exports [resolveEntryDestination](../core/functions/resolveEntryDestination.md)

***

### resolveModifierConvention

Re-exports [resolveModifierConvention](../core/functions/resolveModifierConvention.md)

***

### rootCompound

Re-exports [rootCompound](../core/functions/rootCompound.md)

***

### RULE\_CATALOG

Re-exports [RULE_CATALOG](../core/variables/RULE_CATALOG.md)

***

### RULE\_DEFAULT\_SEVERITIES

Re-exports [RULE_DEFAULT_SEVERITIES](../core/variables/RULE_DEFAULT_SEVERITIES.md)

***

### RuleId

Re-exports [RuleId](../core/type-aliases/RuleId.md)

***

### RuleSeverity

Re-exports [RuleSeverity](../core/type-aliases/RuleSeverity.md)

***

### safeProseUrl

Re-exports [safeProseUrl](../core/functions/safeProseUrl.md)

***

### scanCodeBoundaryLine

Re-exports [scanCodeBoundaryLine](../core/functions/scanCodeBoundaryLine.md)

***

### scanInlineMetadata

Re-exports [scanInlineMetadata](../core/functions/scanInlineMetadata.md)

***

### scanInlineTagCandidatesOutsideCode

Re-exports [scanInlineTagCandidatesOutsideCode](../core/functions/scanInlineTagCandidatesOutsideCode.md)

***

### scanInlineTags

Re-exports [scanInlineTags](../core/functions/scanInlineTags.md)

***

### scanInlineTagsOutsideCode

Re-exports [scanInlineTagsOutsideCode](../core/functions/scanInlineTagsOutsideCode.md)

***

### scanSelectorHeaderCandidates

Re-exports [scanSelectorHeaderCandidates](../core/functions/scanSelectorHeaderCandidates.md)

***

### scanSelectorHeaderMetadata

Re-exports [scanSelectorHeaderMetadata](../core/functions/scanSelectorHeaderMetadata.md)

***

### scopeMatchesBase

Re-exports [scopeMatchesBase](../core/functions/scopeMatchesBase.md)

***

### scopePreludeBase

Re-exports [scopePreludeBase](../core/functions/scopePreludeBase.md)

***

### segmentCssDocRecords

Re-exports [segmentCssDocRecords](../core/functions/segmentCssDocRecords.md)

***

### selectExampleIndices

Re-exports [selectExampleIndices](../core/functions/selectExampleIndices.md)

***

### selectExamples

Re-exports [selectExamples](../core/functions/selectExamples.md)

***

### selectorPartClassNames

Re-exports [selectorPartClassNames](../core/functions/selectorPartClassNames.md)

***

### splitAstPartArg

Re-exports [splitAstPartArg](../core/functions/splitAstPartArg.md)

***

### splitModifierArg

Re-exports [splitModifierArg](../core/functions/splitModifierArg.md)

***

### splitPartArg

Renames and re-exports [splitAstPartArg](../core/functions/splitAstPartArg.md)

***

### stateSelector

Re-exports [stateSelector](../core/functions/stateSelector.md)

***

### stripCommentFraming

Re-exports [stripCommentFraming](../core/functions/stripCommentFraming.md)

***

### StructureCustomMediaRef

Re-exports [StructureCustomMediaRef](../core/interfaces/StructureCustomMediaRef.md)

***

### structureCustomMediaRefs

Re-exports [structureCustomMediaRefs](../core/functions/structureCustomMediaRefs.md)

***

### StructureNode

Re-exports [StructureNode](../core/interfaces/StructureNode.md)

***

### structureSelectorOccurrences

Re-exports [structureSelectorOccurrences](../core/functions/structureSelectorOccurrences.md)

***

### StructureVariant

Re-exports [StructureVariant](../core/interfaces/StructureVariant.md)

***

### toJson

Re-exports [toJson](../core/lite/functions/toJson.md)

***

### toMermaid

Re-exports [toMermaid](../core/functions/toMermaid.md)

***

### toMermaidVariants

Re-exports [toMermaidVariants](../core/functions/toMermaidVariants.md)
