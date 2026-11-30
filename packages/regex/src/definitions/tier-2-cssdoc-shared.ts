import type { CaptureNames } from "../generated/capture-names.ts";
import type { NamedRegExp, PatternDefinition } from "../types.ts";
/**
 * Shared complete-token matchers used by parsers, providers, and emitters.
 *
 * @module
 */

/* oxlint-disable typescript/no-unsafe-type-assertion -- Capture names are generated from these native declarations. */

/** Complete typed structure reference. */
export const CSSDOC_TYPED_REFERENCE =
  /^(?<kind>component|name|utility|declaration)\s+(?<identifier>[\w-]+(?:\.[\w-]+)*)(?::(?<profile>[\w-]+))?(?:\s+(?<restricted>restricted))?$/u as NamedRegExp<
    CaptureNames["CSSDOC_TYPED_REFERENCE"]
  >;
/** Complete shorthand structure reference. */
export const CSSDOC_SHORTHAND_REFERENCE =
  /^(?<identifier>[\w-]+(?:\.[\w-]+)*)(?::(?<profile>[\w-]+))?(?:\s+(?<restricted>restricted))?$/u as NamedRegExp<
    CaptureNames["CSSDOC_SHORTHAND_REFERENCE"]
  >;
/** Complete default or named structure slot. */
export const CSSDOC_STRUCTURE_SLOT_FULL =
  /^slot(?:\[\s*name\s*=\s*["']?(?<name>[\w-]+)["']?\s*\])?$/u as NamedRegExp<
    CaptureNames["CSSDOC_STRUCTURE_SLOT_FULL"]
  >;
/** Complete structure record kind. */
export const CSSDOC_STRUCTURE_RECORD_KIND: RegExp = /^(?:component|name|utility|declaration)$/u;
/** Legacy inline link containing a canonical modifier reference. */
export const CSSDOC_LEGACY_INLINE_LINK =
  /\{@link\s+(?<reference>\.?[\w-]+|\[[^\]]*\])\s*\}/u as NamedRegExp<
    CaptureNames["CSSDOC_LEGACY_INLINE_LINK"]
  >;
/** Inline link text to remove from a legacy note. */
export const CSSDOC_INLINE_LINK_CONTENT: RegExp = /\{@link\s[^}]*\}/u;
/** Leading canonical reference and its remaining note. */
export const CSSDOC_CANONICAL_AND_NOTE =
  /^(?<reference>\.?[\w-]+(?![\w-])|\[[^\]]*\])(?<note>.*)$/u as NamedRegExp<
    CaptureNames["CSSDOC_CANONICAL_AND_NOTE"]
  >;
/** Deprecated annotation and its prose. */
export const CSSDOC_DEPRECATED_ANNOTATION =
  /^(?:[-—]\s*)?@deprecated\b(?<note>[\s\S]*)$/u as NamedRegExp<
    CaptureNames["CSSDOC_DEPRECATED_ANNOTATION"]
  >;
/** Alias annotation and its prose. */
export const CSSDOC_ALIAS_ANNOTATION = /^(?:[-—]\s*)?@alias\b(?<note>[\s\S]*)$/u as NamedRegExp<
  CaptureNames["CSSDOC_ALIAS_ANNOTATION"]
>;
/** Inline privacy marker. */
export const CSSDOC_PRIVATE_INLINE: RegExp = /\{@private\}/u;
/** Custom function name at the start of a declaration. */
export const CSSDOC_CUSTOM_FUNCTION_PREFIX = /^(?<name>--[\w-]+)/u as NamedRegExp<
  CaptureNames["CSSDOC_CUSTOM_FUNCTION_PREFIX"]
>;
/** Terminal selector compound, without rescanning its suffixes. */
export const CSSDOC_FINAL_COMPOUND = /(?<![^\s>~+])(?<selector>[^\s>~+]+)\s*$/u as NamedRegExp<
  CaptureNames["CSSDOC_FINAL_COMPOUND"]
>;
/** Numbered annotation row and its remaining text. */
export const CSSDOC_ANNOTATION_MARKER = /^(?<number>\d+)\.(?<text>[\s\S]*)$/u as NamedRegExp<
  CaptureNames["CSSDOC_ANNOTATION_MARKER"]
>;
/** Leading prose tag name. */
export const CSSDOC_LEADING_TAG = /^@(?<name>[A-Za-z][\w-]*)/u as NamedRegExp<
  CaptureNames["CSSDOC_LEADING_TAG"]
>;
/* oxlint-enable typescript/no-unsafe-type-assertion */

/** Shared complete-token pattern metadata. */
export const TIER_2_CSSDOC_SHARED_PATTERNS: Record<string, PatternDefinition> = {
  CSSDOC_TYPED_REFERENCE: {
    name: "CSSDOC_TYPED_REFERENCE",
    tier: 2,
    regex: CSSDOC_TYPED_REFERENCE,
    description: "Complete typed structure reference",
    fixtures: {
      passes: [
        { input: "component a" },
        { input: "name menu.item" },
        { input: "utility alert:compact restricted" },
      ],
      fails: [
        { input: "component", reason: "outside the token grammar" },
        { input: "modifier a", reason: "outside the token grammar" },
      ],
    },
  },
  CSSDOC_SHORTHAND_REFERENCE: {
    name: "CSSDOC_SHORTHAND_REFERENCE",
    tier: 2,
    regex: CSSDOC_SHORTHAND_REFERENCE,
    description: "Complete shorthand structure reference",
    fixtures: {
      passes: [{ input: "a" }, { input: "menu.item" }, { input: "alert:compact restricted" }],
      fails: [
        { input: "?", reason: "outside the token grammar" },
        { input: "a:", reason: "outside the token grammar" },
      ],
    },
  },
  CSSDOC_STRUCTURE_SLOT_FULL: {
    name: "CSSDOC_STRUCTURE_SLOT_FULL",
    tier: 2,
    regex: CSSDOC_STRUCTURE_SLOT_FULL,
    description: "Complete structure slot",
    fixtures: {
      passes: [{ input: "slot" }, { input: 'slot[name="label"]' }, { input: "slot[name='main']" }],
      fails: [
        { input: "slots", reason: "outside the token grammar" },
        { input: "slot[name=]", reason: "outside the token grammar" },
      ],
    },
  },
  CSSDOC_STRUCTURE_RECORD_KIND: {
    name: "CSSDOC_STRUCTURE_RECORD_KIND",
    tier: 2,
    regex: CSSDOC_STRUCTURE_RECORD_KIND,
    description: "Complete structure record kind",
    fixtures: {
      passes: [{ input: "component" }, { input: "name" }, { input: "utility" }],
      fails: [
        { input: "modifier", reason: "outside the token grammar" },
        { input: "components", reason: "outside the token grammar" },
      ],
    },
  },
  CSSDOC_LEGACY_INLINE_LINK: {
    name: "CSSDOC_LEGACY_INLINE_LINK",
    tier: 2,
    regex: CSSDOC_LEGACY_INLINE_LINK,
    description: "Legacy canonical inline link",
    fixtures: {
      passes: [
        { input: "{@link .active}" },
        { input: "{@link active}" },
        { input: "{@link [aria-selected=true]}" },
      ],
      fails: [
        { input: "@link active", reason: "outside the token grammar" },
        { input: "{@link}", reason: "outside the token grammar" },
      ],
    },
  },
  CSSDOC_INLINE_LINK_CONTENT: {
    name: "CSSDOC_INLINE_LINK_CONTENT",
    tier: 2,
    regex: CSSDOC_INLINE_LINK_CONTENT,
    description: "Legacy inline link text",
    fixtures: {
      passes: [{ input: "{@link .active}" }, { input: "{@link x}" }, { input: "{@link }" }],
      fails: [
        { input: "@link x", reason: "outside the token grammar" },
        { input: "{@link}", reason: "outside the token grammar" },
      ],
    },
  },
  CSSDOC_CANONICAL_AND_NOTE: {
    name: "CSSDOC_CANONICAL_AND_NOTE",
    tier: 2,
    regex: CSSDOC_CANONICAL_AND_NOTE,
    description: "Canonical reference and note",
    fixtures: {
      passes: [
        { input: ".active" },
        { input: "active Note." },
        { input: "[aria-selected=true] Note." },
      ],
      fails: [
        { input: "?", reason: "outside the token grammar" },
        { input: "[", reason: "outside the token grammar" },
      ],
    },
  },
  CSSDOC_DEPRECATED_ANNOTATION: {
    name: "CSSDOC_DEPRECATED_ANNOTATION",
    tier: 2,
    regex: CSSDOC_DEPRECATED_ANNOTATION,
    description: "Deprecated annotation",
    fixtures: {
      passes: [
        { input: "@deprecated" },
        { input: "@deprecated Note." },
        { input: "— @deprecated Note." },
      ],
      fails: [
        { input: "deprecated", reason: "outside the token grammar" },
        { input: "@deprecation", reason: "outside the token grammar" },
      ],
    },
  },
  CSSDOC_ALIAS_ANNOTATION: {
    name: "CSSDOC_ALIAS_ANNOTATION",
    tier: 2,
    regex: CSSDOC_ALIAS_ANNOTATION,
    description: "Alias annotation",
    fixtures: {
      passes: [{ input: "@alias" }, { input: "@alias .active" }, { input: "- @alias .active" }],
      fails: [
        { input: "alias", reason: "outside the token grammar" },
        { input: "@aliasing", reason: "outside the token grammar" },
      ],
    },
  },
  CSSDOC_PRIVATE_INLINE: {
    name: "CSSDOC_PRIVATE_INLINE",
    tier: 2,
    regex: CSSDOC_PRIVATE_INLINE,
    description: "Inline privacy marker",
    fixtures: {
      passes: [{ input: "{@private}" }],
      fails: [
        { input: "@private", reason: "outside the token grammar" },
        { input: "{@private x}", reason: "outside the token grammar" },
      ],
    },
  },
  CSSDOC_CUSTOM_FUNCTION_PREFIX: {
    name: "CSSDOC_CUSTOM_FUNCTION_PREFIX",
    tier: 2,
    regex: CSSDOC_CUSTOM_FUNCTION_PREFIX,
    description: "Leading custom function name",
    fixtures: {
      passes: [{ input: "--calculate" }, { input: "--a" }, { input: "--_private" }],
      fails: [
        { input: "calculate", reason: "outside the token grammar" },
        { input: "-a", reason: "outside the token grammar" },
      ],
    },
  },
  CSSDOC_FINAL_COMPOUND: {
    name: "CSSDOC_FINAL_COMPOUND",
    tier: 2,
    regex: CSSDOC_FINAL_COMPOUND,
    description: "Terminal selector compound",
    fixtures: {
      passes: [{ input: ".button" }, { input: "[aria-selected=true]" }, { input: ":hover" }],
      fails: [
        { input: ">", reason: "outside the token grammar" },
        { input: "+", reason: "outside the token grammar" },
      ],
    },
  },
  CSSDOC_ANNOTATION_MARKER: {
    name: "CSSDOC_ANNOTATION_MARKER",
    tier: 2,
    regex: CSSDOC_ANNOTATION_MARKER,
    description: "Numbered annotation row",
    fixtures: {
      passes: [{ input: "1.Description" }, { input: "12. Note." }, { input: "0." }],
      fails: [
        { input: "a.", reason: "outside the token grammar" },
        { input: "1", reason: "outside the token grammar" },
      ],
    },
  },
  CSSDOC_LEADING_TAG: {
    name: "CSSDOC_LEADING_TAG",
    tier: 2,
    regex: CSSDOC_LEADING_TAG,
    description: "Leading prose tag name",
    fixtures: {
      passes: [{ input: "@summary" }, { input: "@part" }, { input: "@custom-tag" }],
      fails: [
        { input: "summary", reason: "outside the token grammar" },
        { input: "@1", reason: "outside the token grammar" },
      ],
    },
  },
};
