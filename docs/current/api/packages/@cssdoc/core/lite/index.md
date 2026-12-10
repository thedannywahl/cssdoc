# @cssdoc/core/lite

`@cssdoc/core/lite` — the stylesheet-parse-free surface of `@cssdoc/core`: the model, the doc-comment grammar,
the tag configuration, the modifier matcher, and helpers like [toJson](functions/toJson.md) / [toMermaid](../functions/toMermaid.md) — but
NOT `parseCssDocs`, the one export that needs a stylesheet parser (postcss). A selector-only
CSS parser resolves selector subjects in documentation comments.

Import from here to use cssdoc in a browser bundle without linking PostCSS or a Markdown engine. Prose always uses plain mode. (The main `@cssdoc/core`
entry statically imports postcss for `parseCssDocs`, so importing from it can still bundle postcss
even when only parse-free names are used.) When you do need to parse CSS, use `@cssdoc/core`'s
`parseCssDocs`, or inject your own parser via `ParseOptions.parse` (e.g. `@cssdoc/dialects`'s
`resolveParser`).

## Functions

- [parseDocComment](functions/parseDocComment.md)
- [toJson](functions/toJson.md)

## References

### AffectsHeader

Re-exports [AffectsHeader](../interfaces/AffectsHeader.md)

***

### AUTHOR\_RULE\_NAMES

Re-exports [AUTHOR_RULE_NAMES](../variables/AUTHOR_RULE_NAMES.md)

***

### AuthorRuleId

Re-exports [AuthorRuleId](../type-aliases/AuthorRuleId.md)

***

### blockSourceRange

Re-exports [blockSourceRange](../functions/blockSourceRange.md)

***

### buildCustomMediaDeclarations

Re-exports [buildCustomMediaDeclarations](../functions/buildCustomMediaDeclarations.md)

***

### BuildCustomMediaOptions

Re-exports [BuildCustomMediaOptions](../interfaces/BuildCustomMediaOptions.md)

***

### cardinalityIsDashed

Re-exports [cardinalityIsDashed](../functions/cardinalityIsDashed.md)

***

### cardinalityToken

Re-exports [cardinalityToken](../functions/cardinalityToken.md)

***

### CodeBoundaryState

Re-exports [CodeBoundaryState](../interfaces/CodeBoundaryState.md)

***

### collectDocCommentBlocks

Re-exports [collectDocCommentBlocks](../functions/collectDocCommentBlocks.md)

***

### CssAnimation

Re-exports [CssAnimation](../interfaces/CssAnimation.md)

***

### CssCondition

Re-exports [CssCondition](../interfaces/CssCondition.md)

***

### CSSDOC\_HEADER\_METADATA\_PARENTS

Re-exports [CSSDOC_HEADER_METADATA_PARENTS](../variables/CSSDOC_HEADER_METADATA_PARENTS.md)

***

### CSSDOC\_MODEL\_SCHEMA\_VERSION

Re-exports [CSSDOC_MODEL_SCHEMA_VERSION](../variables/CSSDOC_MODEL_SCHEMA_VERSION.md)

***

### CssDocConfiguration

Re-exports [CssDocConfiguration](../classes/CssDocConfiguration.md)

***

### CssDocEntry

Re-exports [CssDocEntry](../interfaces/CssDocEntry.md)

***

### cssDocEntrySchema

Re-exports [cssDocEntrySchema](../variables/cssDocEntrySchema.md)

***

### CssDocExample

Re-exports [CssDocExample](../interfaces/CssDocExample.md)

***

### CssDocInlineMetadataArgument

Re-exports [CssDocInlineMetadataArgument](../type-aliases/CssDocInlineMetadataArgument.md)

***

### CssDocInlineMetadataOptions

Re-exports [CssDocInlineMetadataOptions](../interfaces/CssDocInlineMetadataOptions.md)

***

### CssDocPropertyName

Re-exports [CssDocPropertyName](../interfaces/CssDocPropertyName.md)

***

### CssDocProseLink

Re-exports [CssDocProseLink](../interfaces/CssDocProseLink.md)

***

### CssDocReference

Re-exports [CssDocReference](../interfaces/CssDocReference.md)

***

### cssDocSchema

Re-exports [cssDocSchema](../variables/cssDocSchema.md)

***

### CssDocSyntaxKind

Re-exports [CssDocSyntaxKind](../type-aliases/CssDocSyntaxKind.md)

***

### CssDocTagDefinition

Re-exports [CssDocTagDefinition](../classes/CssDocTagDefinition.md)

***

### CssDocTagDefinitionOptions

Re-exports [CssDocTagDefinitionOptions](../interfaces/CssDocTagDefinitionOptions.md)

***

### CssDocText

Re-exports [CssDocText](../interfaces/CssDocText.md)

***

### CssElementConstraints

Re-exports [CssElementConstraints](../interfaces/CssElementConstraints.md)

***

### CssElementDeclaration

Re-exports [CssElementDeclaration](../interfaces/CssElementDeclaration.md)

***

### CssElementProfile

Re-exports [CssElementProfile](../interfaces/CssElementProfile.md)

***

### CssFunction

Re-exports [CssFunction](../interfaces/CssFunction.md)

***

### CssInheritedDescription

Re-exports [CssInheritedDescription](../interfaces/CssInheritedDescription.md)

***

### CssLayer

Re-exports [CssLayer](../interfaces/CssLayer.md)

***

### CssMembership

Re-exports [CssMembership](../type-aliases/CssMembership.md)

***

### CssModifier

Re-exports [CssModifier](../interfaces/CssModifier.md)

***

### CssParse

Re-exports [CssParse](../type-aliases/CssParse.md)

***

### CssPart

Re-exports [CssPart](../interfaces/CssPart.md)

***

### CssPropertyDeclared

Re-exports [CssPropertyDeclared](../interfaces/CssPropertyDeclared.md)

***

### CssRecordKind

Re-exports [CssRecordKind](../type-aliases/CssRecordKind.md)

***

### CssRelated

Re-exports [CssRelated](../interfaces/CssRelated.md)

***

### CssReleaseStage

Re-exports [CssReleaseStage](../type-aliases/CssReleaseStage.md)

***

### CssSlot

Re-exports [CssSlot](../interfaces/CssSlot.md)

***

### CssSource

Re-exports [CssSource](../interfaces/CssSource.md)

***

### CssState

Re-exports [CssState](../interfaces/CssState.md)

***

### CssTokenConsumed

Re-exports [CssTokenConsumed](../interfaces/CssTokenConsumed.md)

***

### CssVisibility

Re-exports [CssVisibility](../type-aliases/CssVisibility.md)

***

### DEFAULT\_MODIFIER\_CONVENTION

Re-exports [DEFAULT_MODIFIER_CONVENTION](../variables/DEFAULT_MODIFIER_CONVENTION.md)

***

### DEFAULT\_PSEUDO\_ELEMENTS

Re-exports [DEFAULT_PSEUDO_ELEMENTS](../variables/DEFAULT_PSEUDO_ELEMENTS.md)

***

### DEFAULT\_RELEASE\_STAGES

Re-exports [DEFAULT_RELEASE_STAGES](../variables/DEFAULT_RELEASE_STAGES.md)

***

### DEFAULT\_STATE\_PSEUDO\_CLASSES

Re-exports [DEFAULT_STATE_PSEUDO_CLASSES](../variables/DEFAULT_STATE_PSEUDO_CLASSES.md)

***

### DocCommentBlock

Re-exports [DocCommentBlock](../interfaces/DocCommentBlock.md)

***

### docCommentFenceRanges

Re-exports [docCommentFenceRanges](../functions/docCommentFenceRanges.md)

***

### DocCommentHeaderAnalysis

Re-exports [DocCommentHeaderAnalysis](../interfaces/DocCommentHeaderAnalysis.md)

***

### docCommentPreludeRange

Re-exports [docCommentPreludeRange](../functions/docCommentPreludeRange.md)

***

### DocCommentProse

Re-exports [DocCommentProse](../interfaces/DocCommentProse.md)

***

### DocCommentSegment

Re-exports [DocCommentSegment](../interfaces/DocCommentSegment.md)

***

### DocCondition

Re-exports [DocCondition](../interfaces/DocCondition.md)

***

### DocCssProperty

Re-exports [DocCssProperty](../interfaces/DocCssProperty.md)

***

### DocModifier

Re-exports [DocModifier](../interfaces/DocModifier.md)

***

### DocScope

Re-exports [DocScope](../interfaces/DocScope.md)

***

### DocumentationInheritanceSettings

Re-exports [DocumentationInheritanceSettings](../interfaces/DocumentationInheritanceSettings.md)

***

### ExampleFilter

Re-exports [ExampleFilter](../interfaces/ExampleFilter.md)

***

### fenceContentOffset

Re-exports [fenceContentOffset](../functions/fenceContentOffset.md)

***

### fencedProseRanges

Re-exports [fencedProseRanges](../functions/fencedProseRanges.md)

***

### InheritancePolicy

Re-exports [InheritancePolicy](../type-aliases/InheritancePolicy.md)

***

### inlineCodeRanges

Re-exports [inlineCodeRanges](../functions/inlineCodeRanges.md)

***

### InlineCommentMode

Re-exports [InlineCommentMode](../type-aliases/InlineCommentMode.md)

***

### InlineLinkResult

Re-exports [InlineLinkResult](../type-aliases/InlineLinkResult.md)

***

### InlineTag

Re-exports [InlineTag](../interfaces/InlineTag.md)

***

### InlineTagCandidate

Re-exports [InlineTagCandidate](../interfaces/InlineTagCandidate.md)

***

### isCssIdentifier

Re-exports [isCssIdentifier](../functions/isCssIdentifier.md)

***

### isExampleHeader

Re-exports [isExampleHeader](../functions/isExampleHeader.md)

***

### isPortableSourceKey

Re-exports [isPortableSourceKey](../functions/isPortableSourceKey.md)

***

### isReservedOutputName

Re-exports [isReservedOutputName](../functions/isReservedOutputName.md)

***

### isValidOutputDestination

Re-exports [isValidOutputDestination](../functions/isValidOutputDestination.md)

***

### literalMarkdownText

Re-exports [literalMarkdownText](../functions/literalMarkdownText.md)

***

### maskLeadingBom

Re-exports [maskLeadingBom](../functions/maskLeadingBom.md)

***

### MermaidOptions

Re-exports [MermaidOptions](../interfaces/MermaidOptions.md)

***

### MODIFIER\_PRESETS

Re-exports [MODIFIER_PRESETS](../variables/MODIFIER_PRESETS.md)

***

### ModifierConvention

Re-exports [ModifierConvention](../interfaces/ModifierConvention.md)

***

### ModifierConventionInput

Re-exports [ModifierConventionInput](../type-aliases/ModifierConventionInput.md)

***

### ModifierHit

Re-exports [ModifierHit](../interfaces/ModifierHit.md)

***

### ModifierMatcher

Re-exports [ModifierMatcher](../classes/ModifierMatcher.md)

***

### parseAffectsHeader

Re-exports [parseAffectsHeader](../functions/parseAffectsHeader.md)

***

### parseCssDocPropertyName

Re-exports [parseCssDocPropertyName](../functions/parseCssDocPropertyName.md)

***

### parseCssString

Re-exports [parseCssString](../functions/parseCssString.md)

***

### ParsedDoc

Re-exports [ParsedDoc](../interfaces/ParsedDoc.md)

***

### parseElementToken

Re-exports [parseElementToken](../functions/parseElementToken.md)

***

### parseInlineLink

Re-exports [parseInlineLink](../functions/parseInlineLink.md)

***

### ParseOptions

Re-exports [ParseOptions](../interfaces/ParseOptions.md)

***

### parseRecordReferenceList

Re-exports [parseRecordReferenceList](../functions/parseRecordReferenceList.md)

***

### parseReference

Re-exports [parseReference](../functions/parseReference.md)

***

### parseStructure

Re-exports [parseStructure](../functions/parseStructure.md)

***

### parseStructureRecordRef

Re-exports [parseStructureRecordRef](../functions/parseStructureRecordRef.md)

***

### parseStructureVariants

Re-exports [parseStructureVariants](../functions/parseStructureVariants.md)

***

### projectPublicEntry

Re-exports [projectPublicEntry](../functions/projectPublicEntry.md)

***

### projectPublicExamples

Re-exports [projectPublicExamples](../functions/projectPublicExamples.md)

***

### ProseMode

Re-exports [ProseMode](../type-aliases/ProseMode.md)

***

### ProseSettings

Re-exports [ProseSettings](../interfaces/ProseSettings.md)

***

### RECORD\_TAGS

Re-exports [RECORD_TAGS](../variables/RECORD_TAGS.md)

***

### recordNameOf

Re-exports [recordNameOf](../functions/recordNameOf.md)

***

### redactSurfaceOrigins

Re-exports [redactSurfaceOrigins](../functions/redactSurfaceOrigins.md)

***

### ReferenceMemberKind

Re-exports [ReferenceMemberKind](../type-aliases/ReferenceMemberKind.md)

***

### ReferenceParseResult

Re-exports [ReferenceParseResult](../type-aliases/ReferenceParseResult.md)

***

### ReferenceScope

Re-exports [ReferenceScope](../type-aliases/ReferenceScope.md)

***

### RemarkKindSettings

Re-exports [RemarkKindSettings](../interfaces/RemarkKindSettings.md)

***

### RemarksSettings

Re-exports [RemarksSettings](../interfaces/RemarksSettings.md)

***

### RemarkVisibility

Re-exports [RemarkVisibility](../type-aliases/RemarkVisibility.md)

***

### resolveEntryDestination

Re-exports [resolveEntryDestination](../functions/resolveEntryDestination.md)

***

### resolveModifierConvention

Re-exports [resolveModifierConvention](../functions/resolveModifierConvention.md)

***

### RULE\_CATALOG

Re-exports [RULE_CATALOG](../variables/RULE_CATALOG.md)

***

### RULE\_DEFAULT\_SEVERITIES

Re-exports [RULE_DEFAULT_SEVERITIES](../variables/RULE_DEFAULT_SEVERITIES.md)

***

### RuleId

Re-exports [RuleId](../type-aliases/RuleId.md)

***

### RuleSeverity

Re-exports [RuleSeverity](../type-aliases/RuleSeverity.md)

***

### safeProseUrl

Re-exports [safeProseUrl](../functions/safeProseUrl.md)

***

### scanCodeBoundaryLine

Re-exports [scanCodeBoundaryLine](../functions/scanCodeBoundaryLine.md)

***

### scanInlineMetadata

Re-exports [scanInlineMetadata](../functions/scanInlineMetadata.md)

***

### scanInlineTagCandidatesOutsideCode

Re-exports [scanInlineTagCandidatesOutsideCode](../functions/scanInlineTagCandidatesOutsideCode.md)

***

### scanInlineTags

Re-exports [scanInlineTags](../functions/scanInlineTags.md)

***

### scanInlineTagsOutsideCode

Re-exports [scanInlineTagsOutsideCode](../functions/scanInlineTagsOutsideCode.md)

***

### scanSelectorHeaderCandidates

Re-exports [scanSelectorHeaderCandidates](../functions/scanSelectorHeaderCandidates.md)

***

### scanSelectorHeaderMetadata

Re-exports [scanSelectorHeaderMetadata](../functions/scanSelectorHeaderMetadata.md)

***

### selectExampleIndices

Re-exports [selectExampleIndices](../functions/selectExampleIndices.md)

***

### selectExamples

Re-exports [selectExamples](../functions/selectExamples.md)

***

### splitModifierArg

Re-exports [splitModifierArg](../functions/splitModifierArg.md)

***

### splitPartArg

Renames and re-exports [splitAstPartArg](../functions/splitAstPartArg.md)

***

### stateSelector

Re-exports [stateSelector](../functions/stateSelector.md)

***

### stripCommentFraming

Re-exports [stripCommentFraming](../functions/stripCommentFraming.md)

***

### StructureCustomMediaRef

Re-exports [StructureCustomMediaRef](../interfaces/StructureCustomMediaRef.md)

***

### structureCustomMediaRefs

Re-exports [structureCustomMediaRefs](../functions/structureCustomMediaRefs.md)

***

### StructureNode

Re-exports [StructureNode](../interfaces/StructureNode.md)

***

### structureSelectorOccurrences

Re-exports [structureSelectorOccurrences](../functions/structureSelectorOccurrences.md)

***

### StructureVariant

Re-exports [StructureVariant](../interfaces/StructureVariant.md)

***

### toMermaid

Re-exports [toMermaid](../functions/toMermaid.md)

***

### toMermaidVariants

Re-exports [toMermaidVariants](../functions/toMermaidVariants.md)
