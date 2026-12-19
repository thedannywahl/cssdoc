/**
 * `@cssdoc/core/lite` — the stylesheet-parse-free surface of `@cssdoc/core`: the model, the doc-comment grammar,
 * the tag configuration, the modifier matcher, and helpers like {@link toJson} / {@link toMermaid} — but
 * NOT `parseCssDocs`, the one export that needs a stylesheet parser (postcss). A selector-only
 * CSS parser resolves selector subjects in documentation comments.
 *
 * Import from here to use cssdoc in a browser bundle without linking PostCSS or a Markdown engine. Prose always uses plain mode. (The main `@cssdoc/core`
 * entry statically imports postcss for `parseCssDocs`, so importing from it can still bundle postcss
 * even when only parse-free names are used.) When you do need to parse CSS, use `@cssdoc/core`'s
 * `parseCssDocs`, or inject your own parser via `ParseOptions.parse` (e.g. `@cssdoc/dialects`'s
 * `resolveParser`).
 *
 * @module \@cssdoc/core/lite
 */
import { projectPublicEntry, redactSurfaceOrigins } from "./examples.ts";
import { CSSDOC_MODEL_SCHEMA_VERSION } from "./model-version.ts";
import type { CssDocEntry, CssSelectorContext } from "./model.ts";
import { isPortableSourceKey } from "./reference.ts";

export { CSSDOC_MODEL_SCHEMA_VERSION } from "./model-version.ts";
export { maskLeadingBom } from "./source.ts";

export {
  parsePlainDocComment as parseDocComment,
  isExampleHeader,
  parseStructure,
  parseStructureVariants,
  recordNameOf,
  RECORD_TAGS,
  splitModifierArg,
  structureSelectorOccurrences,
  stripCommentFraming,
} from "./grammar.ts";
export { splitAstPartArg as splitPartArg } from "./part-identity.ts";
export { parsePartModifierArg, parsePartPseudoArg, parsePartStateArg } from "./grammar/headers.ts";
export type { ParsedDoc, DocCssProperty, DocModifier, DocCondition, DocScope } from "./grammar.ts";
export {
  blockSourceRange,
  collectDocCommentBlocks,
  docCommentFenceRanges,
  docCommentPreludeRange,
} from "./blocks.ts";
export type { DocCommentBlock, DocCommentSegment } from "./blocks.ts";
export type { DocCommentHeaderAnalysis } from "./structure-boundaries.ts";
export type { CssDocProseLink, DocCommentProse } from "./prose/shared.ts";
export { isCssIdentifier } from "./identifier.ts";
export { parseCssString } from "./css-string.ts";
export { parseElementToken } from "./element.ts";
export { AUTHOR_RULE_NAMES, RULE_CATALOG, RULE_DEFAULT_SEVERITIES } from "./rules.ts";
export type { AuthorRuleId, RuleId, RuleSeverity } from "./rules.ts";
export { cssDocEntrySchema, cssDocSchema } from "./generated/model-schema.ts";
export {
  fencedProseRanges,
  parseInlineLink,
  scanInlineTagCandidatesOutsideCode,
  scanInlineMetadata,
  scanSelectorHeaderCandidates,
  scanSelectorHeaderMetadata,
  scanInlineTags,
  scanInlineTagsOutsideCode,
} from "./inline.ts";
export type { InlineLinkResult, InlineTag, InlineTagCandidate } from "./inline.ts";
export {
  isPortableSourceKey,
  isReservedOutputName,
  isValidOutputDestination,
  parseAffectsHeader,
  parseRecordReferenceList,
  parseReference,
  resolveEntryDestination,
} from "./reference.ts";
export type {
  AffectsHeader,
  CssDocReference,
  ReferenceMemberKind,
  ReferenceParseResult,
  ReferenceScope,
} from "./reference.ts";
export { literalMarkdownText } from "./prose/text.ts";
export { fenceContentOffset, inlineCodeRanges, scanCodeBoundaryLine } from "./code-boundaries.ts";
export type { CodeBoundaryState } from "./code-boundaries.ts";
export { safeProseUrl } from "./prose/url.ts";
export { parseCssDocPropertyName } from "./property-name.ts";
export { stateSelector } from "./state.ts";
export type { CssDocPropertyName } from "./property-name.ts";
export {
  CSSDOC_HEADER_METADATA_PARENTS,
  CssDocConfiguration,
  CssDocTagDefinition,
  DEFAULT_RELEASE_STAGES,
} from "./configuration.ts";
export type {
  CssDocCustomBlockContract,
  CssDocCustomScalarDescriptor,
  CssDocCustomValueDescriptor,
} from "./custom-block-contract.ts";
export type {
  CssDocCustomBlockOccurrence,
  CssDocCustomBlockRange,
  CssDocCustomBlocks,
} from "./custom-block-model.ts";
export {
  customBlockIdentityConflicts,
  resolveCustomBlockMetadata,
} from "./custom-block-permissions.ts";
export type { ResolvedCustomBlockMetadata } from "./custom-block-permissions.ts";
export type {
  CssDocInlineMetadataArgument,
  CssDocInlineMetadataOptions,
  CssDocSyntaxKind,
  CssDocTagDefinitionOptions,
  InlineCommentMode,
  DocumentationInheritanceSettings,
  InheritancePolicy,
  ProseMode,
  ProseSettings,
  RemarkKindSettings,
  RemarkVisibility,
  RemarksSettings,
} from "./configuration.ts";
export {
  DEFAULT_MODIFIER_CONVENTION,
  DEFAULT_PSEUDO_ELEMENTS,
  DEFAULT_STATE_PSEUDO_CLASSES,
  MODIFIER_PRESETS,
  ModifierMatcher,
  resolveModifierConvention,
} from "./modifier.ts";
export { documentedModifierFamily } from "./modifier-coverage.ts";
export type { ModifierConvention, ModifierConventionInput, ModifierHit } from "./modifier.ts";
export { parseStructureRecordRef, toMermaid, toMermaidVariants } from "./mermaid.ts";
export type { MermaidOptions } from "./mermaid.ts";
export { cardinalityToken, cardinalityIsDashed } from "./cardinality.ts";
export { buildCustomMediaDeclarations, structureCustomMediaRefs } from "./custom-media.ts";
export type { BuildCustomMediaOptions, StructureCustomMediaRef } from "./custom-media.ts";
export {
  projectPublicExamples,
  projectPublicEntry,
  redactSurfaceOrigins,
  selectExampleIndices,
  selectExamples,
  type ExampleFilter,
} from "./examples.ts";
export type {
  CssAnimation,
  CssCondition,
  CssDocEntry,
  CssDocExample,
  CssDocText,
  CssElementConstraints,
  CssElementDeclaration,
  CssElementProfile,
  CssFunction,
  CssInheritedDescription,
  CssInterpolationRange,
  CssLayer,
  CssMembership,
  CssModifier,
  CssParse,
  CssPart,
  CssPropertyDeclared,
  CssRecordKind,
  CssRelated,
  CssReleaseStage,
  CssVisibility,
  CssSlot,
  CssSource,
  CssSelectorContext,
  CssState,
  CssTokenConsumed,
  ParseOptions,
  StructureNode,
  StructureVariant,
} from "./model.ts";

/** Checks a source-qualified target in a complete model snapshot. */
function publicSnapshotTarget(
  model: readonly CssDocEntry[],
  target: CssSelectorContext["target"],
): boolean {
  if (target.providerId !== undefined || !isPortableSourceKey(target.sourceKey)) return false;
  const matches = model.filter(
    (candidate) =>
      candidate.name === target.name &&
      candidate.kind === target.kind &&
      candidate.source?.file === target.sourceKey,
  );
  return matches.length === 1 && matches[0].visibility !== "internal";
}

/**
 * Serialize a versioned documentation model to pretty JSON, omitting private examples by default.
 * Use `@cssdoc/json` for typed custom blocks and source-aware private-link projection.
 *
 * @param model - The entries from `parseCssDocs`.
 * @param options - Set `includePrivate` to retain private content.
 * @returns A versioned model snapshot as JSON.
 * @throws If the snapshot contains typed custom blocks or their declarations.
 */
export function toJson(model: CssDocEntry[], options: { includePrivate?: boolean } = {}): string {
  if (
    model.some(
      (entry) =>
        entry.customBlockData &&
        (entry.customBlockData.declarations.length > 0 ||
          entry.customBlockData.occurrences.some((occurrence) => occurrence.state !== "untyped")),
    )
  ) {
    throw new TypeError("Use @cssdoc/json to serialize typed custom blocks.");
  }
  const entries = options.includePrivate
    ? model
    : model.map((entry) => {
        const projected = redactSurfaceOrigins(
          projectPublicEntry(entry, {
            isCompositionPublic: (target) => publicSnapshotTarget(model, target),
          }),
          (origin) => {
            if (origin.providerId) return false;
            const matches = model.filter(
              (candidate) =>
                candidate.name === origin.name &&
                (!origin.file || candidate.source?.file === origin.file),
            );
            return matches.length === 1 && matches[0].visibility !== "internal";
          },
        );
        const contexts = entry.selectorContexts?.filter(({ target }) =>
          publicSnapshotTarget(model, target),
        );
        if (contexts?.length) projected.selectorContexts = contexts;
        const { membership } = projected;
        if (membership?.status !== "resolved") return projected;
        const { parent } = membership;
        const matches = model.filter(
          (candidate) =>
            !parent.providerId &&
            candidate.name === parent.name &&
            candidate.kind === parent.kind &&
            (!parent.sourceKey || candidate.source?.file === parent.sourceKey),
        );
        if (matches.length === 1 && matches[0].visibility !== "internal") return projected;
        const { membership: _membership, ...safe } = projected;
        return safe;
      });
  return `${JSON.stringify({ modelSchemaVersion: CSSDOC_MODEL_SCHEMA_VERSION, entries }, null, 2)}\n`;
}
