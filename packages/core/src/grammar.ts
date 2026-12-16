/**
 * The CSS doc-comment grammar — an expansive, TSDoc-shaped tag vocabulary parsed out of `/** … *\/`
 * block comments. The tags describe a CSS surface (a component's base class, modifiers, parts, custom
 * properties, functions, animations, layers, conditions, states, slots) and adopt the Custom Elements
 * Manifest names (`@csspart`, `@cssstate`) where they exist.
 *
 * The grammar is specified formally in `@cssdoc/spec`'s `grammar/CssDoc.grammarkdown` (RFC-style,
 * modeling TSDoc's `DeclarationReference.grammarkdown`); the functions here are hand-written to conform
 * to those productions, and a test in `@cssdoc/spec` keeps the spec valid. Which tags are active — and which
 * custom tags to capture — is governed by a {@link CssDocConfiguration}.
 *
 * Notable tags:
 * - `@selector` — explicitly declares the component's base CSS selector when it isn't a plain class
 *   (attribute, ID, compound, `:host`).
 * - `@part` — accepts class, attribute, ID, and `:host`/`:host-context()` selectors, with an optional
 *   `{@as name}` documentation name before the description separator.
 * - `@modifier` — accepts modifier selectors; the stored key matches the AST-extracted modifier
 *   name (attribute inner content for attribute selectors), or an optional `{@as name}`.
 * - `@wrapper` — accepts the same selector forms as `@part`; the stored key is derived the same way
 *   and matched against `@structure` nodes by {@link deriveSelectorName}.
 * - `@structure` — CSS at-rules (`@scope`, `@media`, etc.) inside the body are never treated as new
 *   tag openers; they're accumulated as CSS content.
 *
 * A block looks like:
 * ```css
 * /**
 *  * @component x-banner - A dismissible announcement banner.
 *  * @selector :host
 *  * @modifier [data-size="compact"] — Compressed layout.
 *  * @part [data-slot="action"] {@as cta} — Optional call-to-action area.
 *  * @part #dismiss — The dismiss button.
 *  * @property --banner-bg {@syntax "<color>"} — Background colour.
 *  *\/
 * ```
 *
 * @module
 */
import {
  type NamedRegExp,
  CSSDOC_CUSTOM_FUNCTION_PREFIX,
  LEADING_DOT as REGEX_LEADING_DOT,
  LINE_ENDING as REGEX_LINE_ENDING,
  DOT_CHAR,
} from "@cssdoc/regex";

import { collectDocCommentBlocks, type DocCommentBlock } from "./blocks.ts";
import { CssDocConfiguration } from "./configuration.ts";
import { parseCustomBlock } from "./custom-block-occurrence.ts";
import { assertCustomBlockConfiguration } from "./custom-block-permissions.ts";
import { frameCommentLines } from "./framing.ts";
import type { CaptureNames as LocalCaptureNames } from "./generated/regex-capture-names.ts";
import { requiredCapture } from "./grammar/captures.ts";
import { applyExampleBlock } from "./grammar/examples.ts";
import {
  SELECTOR,
  modifierHeader,
  parsePartArg,
  removeHeaderMetadata,
  splitModifierArg,
  splitQuery,
} from "./grammar/headers.ts";
import type { ParsedDoc } from "./grammar/model.ts";
import { applyCssProperty } from "./grammar/property.ts";
import {
  recordNameFromHeader,
  supportedBlockTag,
  type SupportedBlockTag,
} from "./grammar/record.ts";
import { parseStructure, parseStructureVariants, splitStructureBody } from "./grammar/structure.ts";
import { isCssIdentifier } from "./identifier.ts";
import { privateHeaderMarkers, scanInlineMetadata } from "./inline.ts";
import type { CssParse, CssRecordKind } from "./model.ts";
import { resolvePartDeclarations } from "./part-identity.ts";
import { collectProse, type DocCommentProse } from "./prose/shared.ts";
import { parseAffectsHeader, parseRecordReferenceList } from "./reference.ts";
import { resolveSelectorHeader } from "./selector-header.ts";
import { docProseStart } from "./structure-boundaries.ts";
/* oxlint-disable typescript/no-unsafe-type-assertion -- Capture contracts are generated from native sources. */
/** Reuses the shared leading-dot pattern. */
const LEADING_DOT: RegExp = REGEX_LEADING_DOT;
/** Reuses the shared line-ending pattern. */
const FIRST_LINE_END: RegExp = REGEX_LINE_ENDING;
/** Detects punctuation that begins a selector token. */
const SELECTOR_PREFIX: RegExp = /^[.#[:/]/u;
/** Matches the leading double colon of a pseudo-element. */
const LEADING_PSEUDO: RegExp = /^:{2}/u;
/** Reuses the custom-function prefix grammar. */
const FUNCTION_NAME: typeof CSSDOC_CUSTOM_FUNCTION_PREFIX = CSSDOC_CUSTOM_FUNCTION_PREFIX;
/** Parses a named annotation row and its description. */
const ANNOTATION_ROW =
  /^(?<name>[\w.-]+)(?![\w.-])(?:\s*[-—])?(?<description>[\s\S]*)$/u as NamedRegExp<
    LocalCaptureNames["grammar.ANNOTATION_ROW"]
  >;
/** Parses a numbered reference row and its description. */
const NUMERIC_REF_ROW = /^(?<number>\d+)(?:\.|\s|$)(?<description>[\s\S]*)$/u as NamedRegExp<
  LocalCaptureNames["grammar.NUMERIC_REF_ROW"]
>;
/** Parses a named reference row and its description. */
const NAMED_REF_ROW =
  /^(?<name>[A-Za-z][\w.-]*)(?![\w.-])(?:\s*[-—])?(?<description>[\s\S]*)$/u as NamedRegExp<
    LocalCaptureNames["grammar.NAMED_REF_ROW"]
  >;
/* oxlint-enable typescript/no-unsafe-type-assertion */
/** Matches separators before a numbered reference description. */
const NUMERIC_REF_PREFIX: RegExp = /^[.\s\-—]+/u;
/** Matches separators before a named reference description. */
const NAMED_REF_PREFIX: RegExp = /^[\s\-—]+/u;
/** Recognizes an all-numeric reference identifier. */
const NUMERIC_REF_ID: RegExp = /^\d+$/u;

/**
 * The record-opening tags and the {@link CssRecordKind} each selects, as the default boundary map.
 * `@name` is an alias for `@component`. A {@link CssDocConfiguration} may add more record tags.
 */
export const RECORD_TAGS: Record<string, CssRecordKind> = {
  component: "component",
  name: "component",
  utility: "utility",
  declaration: "declaration",
};

/** Strip the comment framing (`/**`, `*\/`, and leading ` * `) from a raw block-comment body. */
export function stripCommentFraming(raw: string): string {
  return frameCommentLines(raw, "framed")
    .map((line) => line.text + line.ending)
    .join("")
    .trim();
}

/**
 * Parse a doc-comment's inner text or a complete block into a {@link ParsedDoc}. The `configuration`
 * decides which tags are active and which custom tags to capture. Unknown and unsupported tags
 * remain in {@link ParsedDoc.blocks} but don't populate the interpreted fields.
 *
 * @param raw - A complete doc comment or unframed text without leading comment markers.
 * @param configuration - The active tag configuration (defaults to the full standard vocabulary).
 * @param parse - An optional CSS parser used to build structure trees.
 * @returns The structured tags.
 * @throws If custom block configuration is invalid.
 */
export function parsePlainDocComment(
  raw: string,
  configuration: CssDocConfiguration = new CssDocConfiguration(),
  parse?: CssParse,
): ParsedDoc {
  return parsePlainDocCommentBlocks(
    raw,
    collectDocCommentBlocks(raw, configuration),
    configuration,
    parse,
  );
}

/** Parses an already collected set of comment blocks. */
export function parsePlainDocCommentBlocks(
  raw: string,
  blocks: DocCommentBlock[],
  configuration: CssDocConfiguration,
  parse?: CssParse,
): ParsedDoc {
  assertCustomBlockConfiguration(configuration);
  const doc = createParsedDoc(raw, blocks, configuration);
  const ownership: ProseOwnership = {};
  const context: DocBlockContext = { raw, doc, ownership, configuration, parse };
  let privateRecord = false;
  const proseCursor = { index: 0 };
  for (const [blockIndex, block] of blocks.entries()) {
    const tag = supportedBlockTag(block, configuration);
    if (!tag) continue;
    const next = blocks[blockIndex + 1]?.start ?? raw.length;
    const body = proseForBlock(doc.prose, block.start, next, proseCursor);
    privateRecord = applySupportedDocBlock(context, block, tag, body) || privateRecord;
  }
  if (ownership.summary) ownership.summary.field = "summary";
  if (ownership.remarks) ownership.remarks.field = "remarks";
  if (privateRecord) doc.visibility = "internal";
  resolveAuthoredParentMembership(doc);
  resolvePartDeclarations(doc);
  resolveSelectorHeader(doc);
  return doc;
}

/** Advances through source-ordered prose without revisiting earlier blocks. */
function proseForBlock(
  prose: readonly DocCommentProse[],
  start: number,
  end: number,
  cursor: { index: number },
): DocCommentProse | undefined {
  while (cursor.index < prose.length && prose[cursor.index].span.start < start) cursor.index++;
  const candidate: DocCommentProse | undefined = prose[cursor.index];
  return candidate !== undefined && candidate.span.start < end ? candidate : undefined;
}

/** Coalesces identical child-side claims without choosing between conflicting parents. */
function resolveAuthoredParentMembership(doc: ParsedDoc): void {
  const parents = new Set(doc.memberOfDeclarations.map(({ component }) => component));
  if (parents.size !== 1) return;
  doc.memberOf = {
    component: doc.memberOfDeclarations[0].component,
    private: doc.memberOfDeclarations.some((claim) => claim.private),
  };
}

/** Tracks the source occurrence that owns each effective prose field. */
interface ProseOwnership {
  summary?: DocCommentProse | undefined;
  remarks?: DocCommentProse | undefined;
}

/** Carries the state needed to apply one parsed doc block. */
interface DocBlockContext {
  raw: string;
  doc: ParsedDoc;
  ownership: ProseOwnership;
  configuration: CssDocConfiguration;
  parse?: CssParse;
}

/** Retains typed occurrences and withholds private ones from the legacy block projection. */
function collectTypedCustomBlock(
  context: DocBlockContext,
  block: DocCommentBlock,
  tag: SupportedBlockTag,
  body: DocCommentProse | undefined,
): boolean {
  const { configuration, doc } = context;
  const canonical = configuration.tryResolveTagDefinition(tag.tagName);
  if (!canonical?.customBlock || tag.definition.syntaxKind !== "block") return false;
  const occurrence = parseCustomBlock(block, tag.tagName, canonical, configuration);
  (doc.typedCustomBlocks ??= []).push(occurrence);
  if (occurrence.private && body) body.private = true;
  return occurrence.private;
}

/** Applies a supported tag and reports whether it marks a private record. */
function applySupportedDocBlock(
  context: DocBlockContext,
  block: DocCommentBlock,
  tag: SupportedBlockTag,
  body: DocCommentProse | undefined,
): boolean {
  const { doc, raw, ownership, configuration, parse } = context;
  const { definition, rest } = tag;
  if (definition.syntaxKind === "record") {
    doc.component = recordNameFromHeader(rest, configuration);
    doc.kind = definition.recordKind;
    if (body) {
      doc.summary = body.text;
      ownership.summary = body;
    }
    return isPrivateRecordBlock(block, configuration);
  }
  if (definition.syntaxKind === "inline") return false;
  if (collectTypedCustomBlock(context, block, tag, body)) return false;
  if (definition.canonicalName === "example") {
    applyExampleBlock(doc, block, tag.tagName, raw, configuration);
    return false;
  }
  applyProseBlock(doc, block, tag, body, ownership, parse, configuration);
  return false;
}

/** Initializes the parsed-document model and its collections. */
function createParsedDoc(
  raw: string,
  blocks: DocCommentBlock[],
  configuration: CssDocConfiguration,
): ParsedDoc {
  return {
    blocks,
    prose: collectProse(raw, blocks, configuration),
    modifiers: new Map(),
    modifierSelectors: new Map(),
    surfaceDeclarations: [],
    affects: [],
    parts: new Map(),
    partSelectors: new Map(),
    tokens: new Map(),
    tokenProse: [],
    cssParts: new Map(),
    pseudoElements: new Map(),
    wrappers: new Map(),
    wrapperSelectors: new Map(),
    todos: [],
    cssProperties: [],
    cssStates: new Map(),
    slots: new Map(),
    elements: new Map(),
    elementDeclarations: [],
    functions: new Map(),
    animations: new Map(),
    layers: new Map(),
    conditions: [],
    scopes: [],
    examples: [],
    annotations: new Map(),
    refs: [],
    namedAnnotations: new Map(),
    namedRefs: [],
    privateAnnotationIds: new Set(),
    decorators: {
      preventExtensions: false,
      sealed: false,
      frozen: false,
      isReadonly: false,
    },
    related: [],
    extends: undefined,
    memberOfDeclarations: [],
    hasMemberOfTag: false,
    memberOfInvalid: false,
    memberEntries: [],
    customBlocks: new Map(),
  };
}

/** Detects a private marker in a record-tag header. */
function isPrivateRecordBlock(block: DocCommentBlock, configuration: CssDocConfiguration): boolean {
  const firstLineEnd = block.text.search(FIRST_LINE_END);
  const firstLine = block.text.slice(0, firstLineEnd < 0 ? undefined : firstLineEnd);
  const proseStart = block.header?.proseStart ?? docProseStart(firstLine);
  const header = firstLine.slice(0, proseStart);
  return privateHeaderMarkers(header, configuration).length > 0;
}

/** Applies a private prose block without exposing private fields. */
function applyPrivateProseBlock(
  doc: ParsedDoc,
  block: DocCommentBlock,
  tag: SupportedBlockTag,
  body: DocCommentProse,
  ownership: ProseOwnership,
  parse: CssParse | undefined,
  configuration: CssDocConfiguration,
): void {
  const { canonicalName, tagNameWithoutAt } = tag.definition;
  if (canonicalName === "remarks") return;
  const header = body.header.slice(tag.tagName.length + 1);
  let safeRest = removeHeaderMetadata(header, privateHeaderMarkers(header, configuration)).trim();
  if (canonicalName === "annotation" || canonicalName === "ref") {
    const headerRest = body.header.slice(tag.tagName.length + 1).trim();
    safeRest = body.text ? `${headerRest} - ${body.text}` : headerRest;
  }
  if (canonicalName === "structure") {
    const lineEnd = block.text.search(FIRST_LINE_END);
    if (lineEnd >= 0) safeRest += block.text.slice(lineEnd);
  }
  applyBlockTag(doc, canonicalName, tagNameWithoutAt, safeRest, parse, configuration);
}

/** Routes prose blocks to ownership handling or tag parsing. */
function applyProseBlock(
  doc: ParsedDoc,
  block: DocCommentBlock,
  tag: SupportedBlockTag,
  body: DocCommentProse | undefined,
  ownership: ProseOwnership,
  parse: CssParse | undefined,
  configuration: CssDocConfiguration,
): void {
  const { canonicalName, tagNameWithoutAt } = tag.definition;
  if (
    canonicalName === "remarks" &&
    body?.remarkKind !== undefined &&
    !configuration.isRemarkKindEnabled(body.remarkKind)
  ) {
    return;
  }
  if (body?.private) {
    applyPrivateProseBlock(doc, block, tag, body, ownership, parse, configuration);
    return;
  }
  if (canonicalName === "remarks" && body) {
    if (body.remarkKind === undefined) {
      ownership.remarks = body;
      doc.remarks = doc.remarks ? `${doc.remarks}\n\n${body.text}` : body.text;
    }
    return;
  }
  applyBlockTag(doc, canonicalName, tagNameWithoutAt, tag.rest, parse, configuration);
}

/** Defines the handler signature for recognized block tags. */
type BlockTagHandler = (
  doc: ParsedDoc,
  rest: string,
  parse: CssParse | undefined,
  canonical: string,
  configuration: CssDocConfiguration,
) => void;

/** Finds a trailing restricted marker in a membership header. */
function membershipMarker(query: string, configuration: CssDocConfiguration) {
  return scanInlineMetadata(query, configuration).find(
    (tag) =>
      tag.tag === "restricted" &&
      tag.closed &&
      query.slice(tag.nameEnd, tag.end - 1).trim() === "" &&
      tag.start > 0 &&
      query[tag.start - 1].trim() === "" &&
      query.slice(tag.end).trim() === "",
  );
}

/** Handles member and memberOf block tags. */
const MEMBERSHIP_TAG: BlockTagHandler = (doc, rest, _parse, canonical, configuration) => {
  const child = canonical === "memberOf";
  if (child) doc.hasMemberOfTag = true;
  const { query } = splitQuery(rest, false);
  const marker = membershipMarker(query, configuration);
  const names = parseRecordReferenceList(marker ? query.slice(0, marker.start).trim() : query);
  if (!names || (child && names.length !== 1)) {
    if (child) doc.memberOfInvalid = true;
    return;
  }
  storeMembership(doc, names, Boolean(marker), child);
};

/** Records validated parent- or child-side membership claims. */
function storeMembership(
  doc: ParsedDoc,
  names: string[],
  restricted: boolean,
  child: boolean,
): void {
  if (child) applyMemberOf(doc, names, restricted);
  else for (const name of names) doc.memberEntries.push({ name, private: restricted });
}

/** Stores a single parent relationship when the membership header is unambiguous. */
function applyMemberOf(doc: ParsedDoc, names: string[], privateMarker: boolean): void {
  const [component] = names;
  if (names.length !== 1 || component === undefined) return;
  doc.memberOfDeclarations.push({ component, private: privateMarker });
}

/** Stores reference prose while preserving privacy and precedence. */
function storeReferenceDescription(
  doc: ParsedDoc,
  ref: string | number,
  text: string,
  privateMarker: boolean,
): void {
  if (typeof ref === "number") {
    if (!doc.annotations.has(ref)) doc.annotations.set(ref, text);
    return;
  }
  const existing = doc.namedAnnotations.get(ref);
  doc.namedAnnotations.set(ref, {
    text,
    ...(privateMarker || existing?.private ? { private: true } : {}),
  });
}

/** Parses and stores a named reference row. */
function applyNamedReference(doc: ParsedDoc, cleaned: string, privateMarker: boolean): void {
  const named = NAMED_REF_ROW.exec(cleaned);
  if (!named) return;
  const id = requiredCapture(named.groups.name);
  const ref = NUMERIC_REF_ID.test(id) ? Number(id) : id;
  const text =
    requiredCapture(named.groups.description).replace(NAMED_REF_PREFIX, "").trim() || undefined;
  doc.namedRefs.push({
    ref,
    ...(text ? { text } : {}),
    ...(privateMarker ? { private: true } : {}),
    attachment: "record",
  });
  if (privateMarker) doc.privateAnnotationIds.add(ref);
  if (text) storeReferenceDescription(doc, ref, text, privateMarker);
}

/** Parses and stores a numeric reference row. */
function applyNumericReference(doc: ParsedDoc, cleaned: string, privateMarker: boolean): boolean {
  const numeric = NUMERIC_REF_ROW.exec(cleaned);
  if (!numeric) return false;
  const ref = Number(requiredCapture(numeric.groups.number));
  const text = requiredCapture(numeric.groups.description).replace(NUMERIC_REF_PREFIX, "").trim();
  if (privateMarker) doc.privateAnnotationIds.add(ref);
  if (privateMarker) {
    doc.namedRefs.push({ ref, private: true, attachment: "record", ...(text ? { text } : {}) });
  } else {
    doc.refs.push(ref);
  }
  if (text && !doc.annotations.has(ref)) doc.annotations.set(ref, text);
  return true;
}

/** Extracts the reference header's private marker and cleaned text. */
function referenceHeader(rest: string, configuration: CssDocConfiguration) {
  const { query } = splitQuery(rest, false);
  const lineEnd = query.search(FIRST_LINE_END);
  const header = query.slice(0, lineEnd < 0 ? undefined : lineEnd);
  const marker = privateHeaderMarkers(header, configuration).find((tag) => {
    const subject = header.slice(0, tag.start).trim();
    const match = ANNOTATION_ROW.exec(subject);
    return match?.groups.description === "";
  });
  return {
    privateMarker: marker !== undefined,
    cleaned: removeHeaderMetadata(rest, marker ? [marker] : []),
  };
}

/** Stores a part description and any non-default selector. */
function applyPartDescription(
  doc: ParsedDoc,
  kind: "part" | "wrapper",
  descriptions: Map<string, string>,
  selectors: Map<string, string>,
  rest: string,
  configuration: CssDocConfiguration,
): void {
  const { name, selector, description, explicitName } = parsePartArg(rest, configuration);
  doc.surfaceDeclarations.push({
    kind,
    name,
    selector,
    description: description ?? "",
    ...(explicitName === undefined ? {} : { explicitName }),
  });
  descriptions.set(name, description ?? "");
  if (selector !== `${DOT_CHAR}${name}`) selectors.set(name, selector);
}

/** Stores a description under a normalized CSS part, pseudo-element, or slot name. */
function applyNamedDescription(
  descriptions: Map<string, string>,
  rest: string,
  prefix: RegExp,
): void {
  const { query, description } = splitQuery(rest);
  descriptions.set(query.replace(prefix, ""), description ?? "");
}

/** Reads the first profile value, distinguishing an invalid value from an absent profile. */
function elementProfile(
  query: string,
  metadata: ReturnType<typeof scanInlineMetadata>[number] | undefined,
): string | undefined | null {
  if (!metadata) return undefined;
  if (!metadata.closed) return null;
  const value = query.slice(metadata.nameEnd, metadata.end - 1).trim();
  return isCssIdentifier(value) ? value : null;
}

/** Parses the element selection and optional profile from its header. */
function elementHeader(
  rest: string,
  configuration: CssDocConfiguration,
): { profile: string; body: string; description?: string } {
  const { query, description } = splitQuery(` ${rest}`);
  const tags = scanInlineMetadata(query, configuration).filter((tag) => tag.tag === "profile");
  const profile = elementProfile(query, tags.at(0));
  let clean = query;
  for (const tag of tags.toReversed()) {
    clean = `${clean.slice(0, tag.start)}${clean.slice(tag.end)}`;
  }
  return {
    profile: profile ?? "",
    body: clean.trim(),
    ...(description ? { description } : {}),
  };
}

/** Maps supported block-tag names to model updates. */
const BLOCK_TAG_HANDLERS: Readonly<Record<string, BlockTagHandler>> = {
  selector: (doc, rest) => {
    // Match a full selector token: consecutive bracket groups, :host(-context(…)), or a plain \S+ token.

    const { query } = splitQuery(rest);
    doc.className = SELECTOR.exec(query)?.[0] ?? "";
    doc.fullSelector = query;
  },
  stage: (doc, rest) => {
    doc.releaseStage = splitQuery(rest, false).query;
  },
  remarks: (doc, rest) => {
    doc.remarks = rest.trim();
  },
  since: (doc, rest) => {
    doc.since = splitQuery(rest, false).query;
  },
  group: (doc, rest) => {
    doc.group = splitQuery(rest, false).query;
  },
  structure: (doc, rest, parse) => {
    const { description, css } = splitStructureBody(rest);
    const variants = parseStructureVariants(css, parse, doc.component);
    doc.structure = variants
      ? (variants[0]?.nodes ?? [])
      : parseStructure(css, parse, doc.component);
    if (variants) doc.structureVariants = variants;
    if (description) doc.structureDescription = description;
  },
  modifier: (doc, rest, _parse, _canonical, configuration) => {
    const header = modifierHeader(rest, configuration);
    const {
      name: mName,
      selector: mSel,
      description: mDesc,
    } = splitModifierArg(header.text, configuration);
    const body = {
      description: mDesc ?? "",
      ...(header.hasMetadata ? { headerMetadata: true } : {}),
    };
    const documentation = { ...body, ...header.metadata };
    doc.surfaceDeclarations.push({
      kind: "modifier",
      name: mName,
      selector: mSel,
      documentation,
    });
    doc.modifiers.set(mName, documentation);
    // Store only when the selector is a genuine CSS token (not a bare modifier name) and non-trivially different from `.${name}`.

    if (mSel !== `${DOT_CHAR}${mName}` && SELECTOR_PREFIX.test(mSel)) {
      doc.modifierSelectors.set(mName, mSel);
    }
  },
  affects: (doc, rest) => {
    const { query, description } = splitQuery(rest);
    const header = parseAffectsHeader(query);
    if (header) doc.affects.push({ ...header, description });
  },
  part: (doc, rest, _parse, _canonical, configuration) => {
    applyPartDescription(doc, "part", doc.parts, doc.partSelectors, rest, configuration);
  },
  token: (doc, rest) => {
    // Keep a boundary before a leading divider after the block header has been trimmed.
    const { query: head, description } = splitQuery(` ${rest}`);
    if (!head.trim()) {
      if (description?.trim()) doc.tokenProse.push(description);
      return;
    }
    for (const authoredName of head.split(",").map((name) => name.trim())) {
      const existing = doc.tokens.get(authoredName);
      if (existing === undefined || !existing.trim()) {
        doc.tokens.set(authoredName, description ?? "");
      }
    }
  },
  csspart: (doc, rest) => {
    // A shadow-DOM `::part()` name — a bare identifier (tolerate a stray leading dot).
    applyNamedDescription(doc.cssParts, rest, LEADING_DOT);
  },
  pseudo: (doc, rest) => {
    // A native pseudo-element, named as `::before` or `before` (tolerate the leading `::`).
    applyNamedDescription(doc.pseudoElements, rest, LEADING_PSEUDO);
  },
  wrapper: (doc, rest, _parse, _canonical, configuration) => {
    applyPartDescription(doc, "wrapper", doc.wrappers, doc.wrapperSelectors, rest, configuration);
  },
  property: (doc, rest, _parse, _canonical, configuration) => {
    applyCssProperty(doc, rest, configuration);
  },
  cssstate: (doc, rest) => {
    const { query, description } = splitQuery(rest);
    doc.cssStates.set(query, description ?? "");
  },
  slot: (doc, rest) => {
    const { query, description } = splitQuery(` ${rest}`);
    doc.slots.set(query.replace(LEADING_DOT, ""), description ?? "");
  },
  element: (doc, rest, _parse, _canonical, configuration) => {
    const header = elementHeader(rest, configuration);
    if (!header.body) return;
    const { profile, body, description } = header;
    const existing = doc.elements.get(profile) ?? [];
    existing.push(body);
    doc.elements.set(profile, existing);
    doc.elementDeclarations.push({
      selection: body,
      ...(profile ? { profile } : {}),
      ...(description ? { description } : {}),
    });
  },
  function: (doc, rest) => {
    const { query, description } = splitQuery(rest);
    const nameMatch = FUNCTION_NAME.exec(query);
    if (nameMatch) doc.functions.set(requiredCapture(nameMatch.groups.name), description ?? "");
  },
  keyframes: (doc, rest) => {
    const { query, description } = splitQuery(rest);
    doc.animations.set(query, description ?? "");
  },
  layer: (doc, rest) => {
    const { query, description } = splitQuery(rest);
    for (const layer of query.split(",").map((name) => name.trim())) {
      if (layer) doc.layers.set(layer, description ?? "");
    }
  },
  deprecated: (doc, rest) => {
    const { query, description } = splitQuery(` ${rest}`, false);
    doc.deprecated = description ?? query;
    doc.deprecatedReplacement = query || undefined;
  },
  annotation: (doc, rest, _parse, _canonical, configuration) => {
    const { privateMarker, cleaned } = referenceHeader(rest, configuration);
    const { query, description } = splitQuery(cleaned, false);
    if (description === undefined) return;
    const match = ANNOTATION_ROW.exec(query);
    if (!match || match.groups.description !== "") return;
    const id = requiredCapture(match.groups.name);
    const text = description.trim();
    const ref = NUMERIC_REF_ID.test(id) ? Number(id) : id;
    if (typeof ref === "number") doc.annotations.set(ref, text);
    else doc.namedAnnotations.set(ref, { text, ...(privateMarker ? { private: true } : {}) });
    if (privateMarker) doc.privateAnnotationIds.add(ref);
  },
  ref: (doc, rest, _parse, _canonical, configuration) => {
    const { privateMarker, cleaned } = referenceHeader(rest, configuration);
    if (!applyNumericReference(doc, cleaned, privateMarker)) {
      applyNamedReference(doc, cleaned, privateMarker);
    }
  },
  readonly: (doc) => {
    doc.decorators.isReadonly = true;
  },
  global: (doc) => {
    doc.global = true;
  },
  preventExtensions: (doc) => {
    doc.decorators.preventExtensions = true;
  },
  sealed: (doc) => {
    doc.decorators.sealed = true;
  },
  frozen: (doc) => {
    doc.decorators.frozen = true;
  },
  related: (doc, rest) => {
    const { query, description } = splitQuery(rest, false);
    doc.related.push({ name: query.replace(LEADING_DOT, ""), description });
  },
  extends: (doc, rest) => {
    const source = splitQuery(rest, false).query;
    if (source) doc.extends = source;
  },
  memberOf: MEMBERSHIP_TAG,
  member: MEMBERSHIP_TAG,
};

/** Dispatches condition tags, standard handlers, and custom tags. */
function applyBlockTag(
  doc: ParsedDoc,
  canonical: string,
  tagName: string,
  rest: string,
  parse: CssParse | undefined,
  configuration: CssDocConfiguration,
): void {
  if (canonical === "scope") {
    const { query, description } = splitQuery(` ${rest}`);
    doc.scopes.push({ prelude: query, description });
    return;
  }
  if (canonical === "container" || canonical === "supports" || canonical === "media") {
    const { query, description } = splitQuery(rest);
    doc.conditions.push({ type: canonical, query, description });
    return;
  }
  if (Object.hasOwn(BLOCK_TAG_HANDLERS, canonical)) {
    BLOCK_TAG_HANDLERS[canonical](doc, rest, parse, canonical, configuration);
    return;
  }
  // A supported custom block tag: capture its content, keyed by tag name.
  const list = doc.customBlocks.get(tagName) ?? [];
  list.push(rest);
  doc.customBlocks.set(tagName, list);
}

export { recordNameOf } from "./grammar/record.ts";
export { parseStructure, parseStructureVariants } from "./grammar/structure.ts";

export type {
  DocCondition,
  DocCssProperty,
  DocModifier,
  DocScope,
  DocSurfaceDeclaration,
  ParsedDoc,
} from "./grammar/model.ts";

export { isExampleHeader } from "./grammar/examples.ts";

export {
  deriveSelectorName,
  splitModifierArg,
  structureSelectorOccurrences,
} from "./grammar/headers.ts";
