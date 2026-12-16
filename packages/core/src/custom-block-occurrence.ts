import { blockSourceRange, type DocCommentBlock } from "./blocks.ts";
import type {
  CssDocConfiguration,
  CssDocSyntaxKind,
  CssDocTagDefinition,
} from "./configuration.ts";
import type { CssDocCustomBlockContract } from "./custom-block-contract.ts";
import { resolveCustomBlockMetadata } from "./custom-block-permissions.ts";
import { decodeCustomBlockValue, type CustomBlockValue } from "./custom-block-value.ts";
import type { ParsedDoc } from "./grammar/model.ts";
import type { SupportedBlockTag } from "./grammar/record.ts";
import {
  privateHeaderMarkers,
  scanSelectorHeaderCandidates,
  type InlineTagCandidate,
} from "./inline.ts";
import type { DocCommentProse } from "./prose/shared.ts";

/** Source-relative half-open UTF-16 range. */
interface Range {
  start: number;
  end: number;
}

/** A typed-block parsing problem and its authored range. */
interface CustomBlockIssue {
  reason: "metadata" | "placement" | "missing" | "syntax" | "type" | "enum" | "integer";
  range: Range;
}

/** Metadata validation context for one block header. */
interface MetadataContext {
  text: string;
  offset: number;
  block: DocCommentBlock;
  definition: CssDocTagDefinition;
  configuration: CssDocConfiguration;
}

/** Typed occurrence before its record and source-file owner are attached. */
export interface ParsedCustomBlock {
  /** This occurrence has an explicit value contract. */
  kind: "typed";
  /** Authored block-tag spelling without its at sign. */
  tagName: string;
  /** Canonical block-tag name without its at sign. */
  canonicalName: string;
  /** Explicit declaration used for decoding the occurrence. */
  declaration: CssDocCustomBlockContract;
  /** Raw legacy block content, including metadata and prose. */
  rawText: string;
  /** Full authored block range relative to the original doc comment. */
  range: Range;
  /** Authored value token. */
  raw: string;
  /** Value range relative to the original doc comment. */
  valueRange: Range;
  /** Where the value occurs relative to the prose divider. */
  placement: "header" | "body";
  /** Whether the occurrence must be withheld from public projection. */
  private: boolean;
  /** Prose following a header-form value or continuing on later lines. */
  prose?: string;
  /** Decoded value, absent when invalid or optional and missing. */
  value?: CustomBlockValue;
  /** Problems found in the value or header metadata. */
  issues: CustomBlockIssue[];
}

/** A declared custom block without a value contract. */
interface ParsedUntypedCustomBlock {
  /** This occurrence has no declared value type. */
  kind: "untyped";
  /** Registered syntax kind for the authored tag. */
  syntaxKind: CssDocSyntaxKind;
  /** Authored block-tag spelling without its at sign. */
  tagName: string;
  /** Canonical block-tag name without its at sign. */
  canonicalName: string;
  /** Content retained for compatibility with the legacy block projection. */
  rawText: string;
  /** Full authored block range relative to the original doc comment. */
  range: Range;
  /** Whether the occurrence is private. */
  private: boolean;
}

/** Source-ordered custom block data before record ownership is attached. */
export type ParsedCustomBlockOccurrence = ParsedCustomBlock | ParsedUntypedCustomBlock;

/** Authored block data shared with the grammar's custom-tag path. */
export interface UntypedCustomBlockInput {
  block: DocCommentBlock;
  rawText: string;
  syntaxKind: CssDocSyntaxKind;
  private: boolean;
}

/** Retains typed occurrences for the compatibility projection and later model construction. */
export function collectTypedCustomBlock(
  doc: ParsedDoc,
  configuration: CssDocConfiguration,
  block: DocCommentBlock,
  tag: SupportedBlockTag,
  body: DocCommentProse | undefined,
): boolean {
  const canonical = configuration.tryResolveTagDefinition(tag.tagName);
  if (!canonical?.customBlock || tag.definition.syntaxKind !== "block") return false;
  const occurrence = parseCustomBlock(block, tag.tagName, canonical, configuration);
  if (occurrence.declaration.inlineTags !== undefined) {
    occurrence.declaration = {
      ...occurrence.declaration,
      inlineTags: resolveCustomBlockMetadata(canonical, configuration).tags,
    };
  }
  (doc.typedCustomBlocks ??= []).push(occurrence);
  doc.customBlockOccurrences.push(occurrence);
  if (occurrence.private && body) body.private = true;
  return true;
}

/** Retains an untyped custom block and its source-relative privacy. */
export function parseUntypedCustomBlock(
  input: UntypedCustomBlockInput,
  tagName: string,
  canonical: string,
  configuration: CssDocConfiguration,
): ParsedCustomBlockOccurrence {
  const { block } = input;
  const newline = block.text.indexOf("\n");
  const headerEnd = block.header?.dividerStart ?? (newline === -1 ? block.text.length : newline);
  const privateHeader = privateHeaderMarkers(block.text.slice(0, headerEnd), configuration);
  return {
    kind: "untyped",
    syntaxKind: input.syntaxKind,
    tagName,
    canonicalName: configuration.tryResolveTagDefinition(tagName)?.canonicalName ?? canonical,
    rawText: input.rawText,
    range: { start: block.start, end: block.end },
    private: input.private || privateHeader.length > 0,
  };
}

/** Builds the legacy public view from the source-ordered occurrences. */
export function legacyCustomBlocks(
  occurrences: readonly ParsedCustomBlockOccurrence[],
): Map<string, string[]> {
  const blocks = new Map<string, string[]>();
  for (const occurrence of occurrences) {
    if (occurrence.private) continue;
    const list = blocks.get(occurrence.tagName) ?? [];
    list.push(occurrence.rawText);
    blocks.set(occurrence.tagName, list);
  }
  return blocks;
}

/** Finds the range after trimming whitespace without losing its block-relative offsets. */
function trimmedRange(text: string, start: number, end: number): Range {
  const slice = text.slice(start, end);
  const leading = slice.length - slice.trimStart().length;
  const trimmed = slice.trim();
  return { start: start + leading, end: start + leading + trimmed.length };
}

/** Checks a custom header's metadata and conservatively determines occurrence privacy. */
function readMetadata(
  context: MetadataContext,
  candidates: readonly InlineTagCandidate[],
): { private: boolean; issues: CustomBlockIssue[] } {
  const issues: CustomBlockIssue[] = [];
  const seen = new Set<string>();
  let isPrivate = false;
  let previous = 0;
  for (const candidate of candidates) {
    const { name, valid } = validateMetadataCandidate(context, candidate, previous, seen);
    if (name) seen.add(name);
    if (name === "private") isPrivate = true;
    if (!valid) {
      isPrivate = true;
      issues.push({
        reason: "metadata",
        range: blockSourceRange(
          context.block,
          context.offset + candidate.start,
          context.offset + candidate.end,
        ),
      });
    }
    previous = candidate.end;
  }
  if (candidates.length > 0 && context.text.slice(previous).trim() !== "") {
    isPrivate = true;
    issues.push({
      reason: "metadata",
      range: blockSourceRange(
        context.block,
        context.offset + previous,
        context.offset + context.text.length,
      ),
    });
  }
  return { private: isPrivate, issues };
}

/** Resolves and validates one authored inline metadata tag. */
function validateMetadataCandidate(
  context: MetadataContext,
  candidate: InlineTagCandidate,
  previous: number,
  seen: ReadonlySet<string>,
): { name?: string; valid: boolean } {
  const { configuration, text } = context;
  const tag = configuration.tryGetTagDefinition(candidate.name);
  const canonical = tag && configuration.tryResolveTagDefinition(candidate.name);
  const name = canonical?.canonicalName;
  if (!tag || !canonical || !configuration.isTagSupported(tag) || !candidate.closed) {
    return { name, valid: false };
  }
  const { canonicalName } = canonical;
  return {
    name: canonicalName,
    valid:
      metadataPermitted(context, canonical, seen) &&
      metadataSeparated(text, candidate, previous) &&
      validMetadataArgument(text, candidate, canonical),
  };
}

/** Applies the block's allowlist and the inline tag's multiplicity. */
function metadataPermitted(
  context: MetadataContext,
  tag: CssDocTagDefinition,
  seen: ReadonlySet<string>,
): boolean {
  const allowed = context.definition.customBlock?.inlineTags?.some(
    (name) =>
      context.configuration.tryResolveTagDefinition(name)?.canonicalName === tag.canonicalName,
  );
  return Boolean(allowed) && (!seen.has(tag.canonicalName) || tag.allowMultiple);
}

/** Requires metadata to be separated from values and neighboring metadata. */
function metadataSeparated(text: string, candidate: InlineTagCandidate, previous: number): boolean {
  return (
    (candidate.start === 0 || text[candidate.start - 1].trim() === "") &&
    (candidate.end === text.length || text[candidate.end].trim() === "") &&
    (previous === 0 || text.slice(previous, candidate.start).trim() === "")
  );
}

/** Applies the inline tag's own argument grammar to a metadata occurrence. */
function validMetadataArgument(
  text: string,
  candidate: InlineTagCandidate,
  tag: CssDocTagDefinition,
): boolean {
  const rule = tag.canonicalName === "private" ? "none" : tag.metadata?.argument;
  const argument = text.slice(candidate.nameEnd, candidate.end - 1).trim();
  return (
    rule !== undefined &&
    (rule !== "none" || argument === "") &&
    (rule !== "required" || argument !== "")
  );
}

/** Reads the first line and the optional continuation without normalizing source offsets. */
function firstLine(text: string): { end: number; continuation?: string } {
  const newline = text.indexOf("\n");
  if (newline === -1) return { end: text.length };
  const end = newline > 0 && text[newline - 1] === "\r" ? newline - 1 : newline;
  return { end, continuation: text.slice(newline + 1).trim() };
}

/** Locates the value and optional prose within the framing-free block. */
function blockValue(
  block: DocCommentBlock,
  argumentStart: number,
  header: string,
  candidates: readonly InlineTagCandidate[],
  line: ReturnType<typeof firstLine>,
): Pick<ParsedCustomBlock, "raw" | "valueRange" | "placement" | "prose"> {
  const headerValue = trimmedRange(
    block.text,
    argumentStart,
    argumentStart + (candidates[0]?.start ?? header.length),
  );
  const placement = headerValue.start < headerValue.end ? "header" : "body";
  const value =
    placement === "header"
      ? headerValue
      : trimmedRange(block.text, block.header?.proseStart ?? line.end, line.end);
  const firstProse =
    placement === "header" && block.header
      ? block.text.slice(block.header.proseStart, line.end).trim()
      : "";
  const prose = [firstProse, line.continuation].filter(Boolean).join("\n");
  return {
    raw: block.text.slice(value.start, value.end),
    valueRange: blockSourceRange(block, value.start, value.end),
    placement,
    ...(prose ? { prose } : {}),
  };
}

/** Validates the value's location and explicit descriptor. */
function validateBlockValue(
  input: ReturnType<typeof blockValue>,
  contract: CssDocCustomBlockContract,
): { value?: CustomBlockValue; issues: CustomBlockIssue[] } {
  const issues: CustomBlockIssue[] = [];
  const { raw, placement, valueRange } = input;
  if (raw && contract.placement !== "either" && contract.placement !== placement) {
    issues.push({ reason: "placement", range: valueRange });
  }
  const decoded = raw ? decodeCustomBlockValue(raw, contract.value) : undefined;
  if (decoded && !decoded.ok) issues.push({ reason: decoded.reason, range: valueRange });
  if (!decoded && !contract.optional) issues.push({ reason: "missing", range: valueRange });
  return { ...(decoded?.ok ? { value: decoded.value } : {}), issues };
}

/** Parses a typed block's value and metadata while preserving authored ranges. */
export function parseCustomBlock(
  block: DocCommentBlock,
  authoredName: string,
  definition: CssDocTagDefinition,
  configuration: CssDocConfiguration,
): ParsedCustomBlock {
  const contract = definition.customBlock;
  if (!contract) throw new Error("Cannot parse a typed block without a declaration.");
  const line = firstLine(block.text);
  const argumentStart = authoredName.length + 1;
  const headerEnd = block.header?.dividerStart ?? line.end;
  const header = block.text.slice(argumentStart, headerEnd);
  const candidates = scanSelectorHeaderCandidates(header, configuration, true);
  const metadata = readMetadata(
    { text: header, offset: argumentStart, block, definition, configuration },
    candidates,
  );
  const located = blockValue(block, argumentStart, header, candidates, line);
  const decoded = validateBlockValue(located, contract);
  const issues = [...metadata.issues, ...decoded.issues];
  return {
    ...located,
    kind: "typed",
    tagName: authoredName,
    canonicalName: definition.canonicalName,
    declaration: contract,
    rawText: block.text.slice(authoredName.length + 1).trim(),
    range: { start: block.start, end: block.end },
    private: metadata.private,
    ...(decoded.value !== undefined && issues.length === 0 ? { value: decoded.value } : {}),
    issues,
  };
}
