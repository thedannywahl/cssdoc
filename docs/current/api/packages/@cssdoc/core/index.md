# @cssdoc/core

`@cssdoc/core` — a generic, framework-agnostic documentation extractor for CSS, in the shape of
TSDoc/TypeDoc: parse a small doc-comment grammar plus the CSS AST into a serializable model, then let
an emitter turn that model into whatever output you need (markdown, JSON, a component gallery).

The core makes no assumptions about any project, class prefix, or framework. It:
- reads `/** … */` doc comments in the [grammar](functions/parseDocComment.md) (`@component`, `@remarks`,
  `@modifier`, `@part`, `@property`/`@csspart`/`@cssstate`, `@example`, and a
  `deprecated` tag), adopting the Custom Elements Manifest tag names where they exist;
- AST-extracts the machine facts (base class, `-modifier` families, sub-element parts, consumed and
  declared custom properties, deprecated-alias links) from the actual selectors — so they can't drift;
- returns a [CssDocEntry](interfaces/CssDocEntry.md)[] model (one record per configured record-opening tag), plus a [toJson](lite/functions/toJson.md) helper.

Build a project-specific emitter on top  — the way `typedoc-plugin-markdown` builds on TypeDoc's reflections.

## Parsing comments without CSS

Import `parseDocComment` from `@cssdoc/core/lite` to inspect complete or unframed comments
without loading a stylesheet parser. Blocks include unknown and disabled tags and UTF-16 offsets;
`blockSourceRange` maps offsets back to the input, preserving line endings and whitespace. The
lite entry treats prose as plain text.

`@cssdoc/core/prose` provides Markdown-aware parsing without a stylesheet parser. `scanInlineTags`
finds enabled inline tags with offsets, `parseInlineLink` decodes labels and validates external
URLs, and `parseReference` validates reference framing. Use `@cssdoc/index` to resolve references
against a project scope.

## Schemas and serialization

`toJson` emits a versioned snapshot. `cssDocSchema` and `cssDocEntrySchema` provide static
draft-07 schemas for a snapshot and a single entry from the main or lite entry. Runtime validators
are available separately from `@cssdoc/core/schema`. Use an emitter or the index's public
projection for cross-record link projection.

After editing `packages/core/src/schema.ts`, run `vp run @cssdoc/core#sync:model-schema`.

## Custom media

`buildCustomMediaDeclarations` derives declarations from structure profile references in a
model. `compileCustomMediaDeclarations` parses CSS and builds them in one step. Both accept a
`resolveValue` callback for profile values.

## Example

```ts
import { parseCssDocs, toJson } from "@cssdoc/core";

const model = parseCssDocs(cssWithDocComments);
writeFileSync("css-docs.json", toJson(model));
```

## Classes

- [CssDocConfiguration](classes/CssDocConfiguration.md)
- [CssDocTagDefinition](classes/CssDocTagDefinition.md)
- [ModifierMatcher](classes/ModifierMatcher.md)

## Interfaces

- [AffectsHeader](interfaces/AffectsHeader.md)
- [BuildCustomMediaOptions](interfaces/BuildCustomMediaOptions.md)
- [CodeBoundaryState](interfaces/CodeBoundaryState.md)
- [CompileCustomMediaOptions](interfaces/CompileCustomMediaOptions.md)
- [CssAnimation](interfaces/CssAnimation.md)
- [CssCondition](interfaces/CssCondition.md)
- [CssDocEntry](interfaces/CssDocEntry.md)
- [CssDocExample](interfaces/CssDocExample.md)
- [CssDocInlineMetadataOptions](interfaces/CssDocInlineMetadataOptions.md)
- [CssDocPropertyName](interfaces/CssDocPropertyName.md)
- [CssDocProseLink](interfaces/CssDocProseLink.md)
- [CssDocRecordSegment](interfaces/CssDocRecordSegment.md)
- [CssDocReference](interfaces/CssDocReference.md)
- [CssDocTagDefinitionOptions](interfaces/CssDocTagDefinitionOptions.md)
- [CssDocText](interfaces/CssDocText.md)
- [CssElementConstraints](interfaces/CssElementConstraints.md)
- [CssElementDeclaration](interfaces/CssElementDeclaration.md)
- [CssElementProfile](interfaces/CssElementProfile.md)
- [CssFunction](interfaces/CssFunction.md)
- [CssInheritedDescription](interfaces/CssInheritedDescription.md)
- [CssLayer](interfaces/CssLayer.md)
- [CssModifier](interfaces/CssModifier.md)
- [CssPart](interfaces/CssPart.md)
- [CssPropertyDeclared](interfaces/CssPropertyDeclared.md)
- [CssRelated](interfaces/CssRelated.md)
- [CssSlot](interfaces/CssSlot.md)
- [CssSource](interfaces/CssSource.md)
- [CssState](interfaces/CssState.md)
- [CssTokenConsumed](interfaces/CssTokenConsumed.md)
- [DocCommentBlock](interfaces/DocCommentBlock.md)
- [DocCommentHeaderAnalysis](interfaces/DocCommentHeaderAnalysis.md)
- [DocCommentProse](interfaces/DocCommentProse.md)
- [DocCommentSegment](interfaces/DocCommentSegment.md)
- [DocCondition](interfaces/DocCondition.md)
- [DocCssProperty](interfaces/DocCssProperty.md)
- [DocModifier](interfaces/DocModifier.md)
- [DocScope](interfaces/DocScope.md)
- [DocumentationInheritanceSettings](interfaces/DocumentationInheritanceSettings.md)
- [ExampleFilter](interfaces/ExampleFilter.md)
- [InlineTag](interfaces/InlineTag.md)
- [InlineTagCandidate](interfaces/InlineTagCandidate.md)
- [MermaidOptions](interfaces/MermaidOptions.md)
- [ModifierConvention](interfaces/ModifierConvention.md)
- [ModifierHit](interfaces/ModifierHit.md)
- [ParsedDoc](interfaces/ParsedDoc.md)
- [ParseOptions](interfaces/ParseOptions.md)
- [ProseSettings](interfaces/ProseSettings.md)
- [RemarkKindSettings](interfaces/RemarkKindSettings.md)
- [RemarksSettings](interfaces/RemarksSettings.md)
- [StructureCustomMediaRef](interfaces/StructureCustomMediaRef.md)
- [StructureNode](interfaces/StructureNode.md)
- [StructureVariant](interfaces/StructureVariant.md)

## Type Aliases

- [AuthorRuleId](type-aliases/AuthorRuleId.md)
- [CssDocInlineMetadataArgument](type-aliases/CssDocInlineMetadataArgument.md)
- [CssDocSyntaxKind](type-aliases/CssDocSyntaxKind.md)
- [CssMembership](type-aliases/CssMembership.md)
- [CssParse](type-aliases/CssParse.md)
- [CssRecordKind](type-aliases/CssRecordKind.md)
- [CssReleaseStage](type-aliases/CssReleaseStage.md)
- [CssVisibility](type-aliases/CssVisibility.md)
- [InheritancePolicy](type-aliases/InheritancePolicy.md)
- [InlineCommentMode](type-aliases/InlineCommentMode.md)
- [InlineLinkResult](type-aliases/InlineLinkResult.md)
- [ModifierConventionInput](type-aliases/ModifierConventionInput.md)
- [ProseMode](type-aliases/ProseMode.md)
- [ReferenceMemberKind](type-aliases/ReferenceMemberKind.md)
- [ReferenceParseResult](type-aliases/ReferenceParseResult.md)
- [ReferenceScope](type-aliases/ReferenceScope.md)
- [RemarkVisibility](type-aliases/RemarkVisibility.md)
- [RuleId](type-aliases/RuleId.md)
- [RuleSeverity](type-aliases/RuleSeverity.md)

## Variables

- [AUTHOR\_RULE\_NAMES](variables/AUTHOR_RULE_NAMES.md)
- [CSSDOC\_HEADER\_METADATA\_PARENTS](variables/CSSDOC_HEADER_METADATA_PARENTS.md)
- [CSSDOC\_MODEL\_SCHEMA\_VERSION](variables/CSSDOC_MODEL_SCHEMA_VERSION.md)
- [cssDocEntrySchema](variables/cssDocEntrySchema.md)
- [cssDocSchema](variables/cssDocSchema.md)
- [DEFAULT\_MODIFIER\_CONVENTION](variables/DEFAULT_MODIFIER_CONVENTION.md)
- [DEFAULT\_PSEUDO\_ELEMENTS](variables/DEFAULT_PSEUDO_ELEMENTS.md)
- [DEFAULT\_RELEASE\_STAGES](variables/DEFAULT_RELEASE_STAGES.md)
- [DEFAULT\_STATE\_PSEUDO\_CLASSES](variables/DEFAULT_STATE_PSEUDO_CLASSES.md)
- [MODIFIER\_PRESETS](variables/MODIFIER_PRESETS.md)
- [RECORD\_TAGS](variables/RECORD_TAGS.md)
- [RULE\_CATALOG](variables/RULE_CATALOG.md)
- [RULE\_DEFAULT\_SEVERITIES](variables/RULE_DEFAULT_SEVERITIES.md)

## Functions

- [ampStaysAtScope](functions/ampStaysAtScope.md)
- [blockSourceRange](functions/blockSourceRange.md)
- [buildCustomMediaDeclarations](functions/buildCustomMediaDeclarations.md)
- [cardinalityIsDashed](functions/cardinalityIsDashed.md)
- [cardinalityToken](functions/cardinalityToken.md)
- [collectDocCommentBlocks](functions/collectDocCommentBlocks.md)
- [compileCustomMediaDeclarations](functions/compileCustomMediaDeclarations.md)
- [containsStyleRule](functions/containsStyleRule.md)
- [docCommentFenceRanges](functions/docCommentFenceRanges.md)
- [docCommentPreludeRange](functions/docCommentPreludeRange.md)
- [fenceContentOffset](functions/fenceContentOffset.md)
- [fencedProseRanges](functions/fencedProseRanges.md)
- [inlineCodeRanges](functions/inlineCodeRanges.md)
- [isCssDocComment](functions/isCssDocComment.md)
- [isCssIdentifier](functions/isCssIdentifier.md)
- [isExampleHeader](functions/isExampleHeader.md)
- [isPortableSourceKey](functions/isPortableSourceKey.md)
- [isReservedOutputName](functions/isReservedOutputName.md)
- [isStandalonePartUnion](functions/isStandalonePartUnion.md)
- [isValidOutputDestination](functions/isValidOutputDestination.md)
- [literalMarkdownText](functions/literalMarkdownText.md)
- [maskLeadingBom](functions/maskLeadingBom.md)
- [mergeInheritedEntry](functions/mergeInheritedEntry.md)
- [parseAffectsHeader](functions/parseAffectsHeader.md)
- [parseCssDocPropertyName](functions/parseCssDocPropertyName.md)
- [parseCssDocs](functions/parseCssDocs.md)
- [parseCssDocsWithPartNames](functions/parseCssDocsWithPartNames.md)
- [parseCssString](functions/parseCssString.md)
- [parseDocComment](functions/parseDocComment.md)
- [parseElementToken](functions/parseElementToken.md)
- [parseInlineLink](functions/parseInlineLink.md)
- [parseRecordReferenceList](functions/parseRecordReferenceList.md)
- [parseReference](functions/parseReference.md)
- [parseStructure](functions/parseStructure.md)
- [parseStructureRecordRef](functions/parseStructureRecordRef.md)
- [parseStructureVariants](functions/parseStructureVariants.md)
- [projectPublicEntry](functions/projectPublicEntry.md)
- [projectPublicExamples](functions/projectPublicExamples.md)
- [readCssPropertyDescriptors](functions/readCssPropertyDescriptors.md)
- [recordNameOf](functions/recordNameOf.md)
- [redactSurfaceOrigins](functions/redactSurfaceOrigins.md)
- [resolveEntryDestination](functions/resolveEntryDestination.md)
- [resolveModifierConvention](functions/resolveModifierConvention.md)
- [rootCompound](functions/rootCompound.md)
- [safeProseUrl](functions/safeProseUrl.md)
- [scanCodeBoundaryLine](functions/scanCodeBoundaryLine.md)
- [scanInlineMetadata](functions/scanInlineMetadata.md)
- [scanInlineTagCandidatesOutsideCode](functions/scanInlineTagCandidatesOutsideCode.md)
- [scanInlineTags](functions/scanInlineTags.md)
- [scanInlineTagsOutsideCode](functions/scanInlineTagsOutsideCode.md)
- [scanSelectorHeaderCandidates](functions/scanSelectorHeaderCandidates.md)
- [scanSelectorHeaderMetadata](functions/scanSelectorHeaderMetadata.md)
- [scopeMatchesBase](functions/scopeMatchesBase.md)
- [scopePreludeBase](functions/scopePreludeBase.md)
- [segmentCssDocRecords](functions/segmentCssDocRecords.md)
- [selectExampleIndices](functions/selectExampleIndices.md)
- [selectExamples](functions/selectExamples.md)
- [selectorPartClassNames](functions/selectorPartClassNames.md)
- [splitAstPartArg](functions/splitAstPartArg.md)
- [splitModifierArg](functions/splitModifierArg.md)
- [stateSelector](functions/stateSelector.md)
- [stripCommentFraming](functions/stripCommentFraming.md)
- [structureCustomMediaRefs](functions/structureCustomMediaRefs.md)
- [structureSelectorOccurrences](functions/structureSelectorOccurrences.md)
- [toMermaid](functions/toMermaid.md)
- [toMermaidVariants](functions/toMermaidVariants.md)

## References

### splitPartArg

Renames and re-exports [splitAstPartArg](functions/splitAstPartArg.md)

***

### toJson

Re-exports [toJson](lite/functions/toJson.md)
