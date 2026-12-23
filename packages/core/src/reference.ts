import {
  LOWERCASE_HYPHENATED_NAME,
  BACKSLASH_CHAR,
  BRACE_CLOSE_CHAR,
  BRACE_OPEN_CHAR,
  BRACKET_CLOSE_CHAR,
  BRACKET_OPEN_CHAR,
  COLON_CHAR,
  FORWARD_SLASH_CHAR,
  PAREN_CLOSE_CHAR,
  PAREN_OPEN_CHAR,
  POUND_CHAR,
  QUOTE_DOUBLE_CHAR,
} from "@cssdoc/regex";

import type { CssRecordKind } from "./model.ts";
import { hasControlCharacters } from "./prose/url.ts";
import { isCssRecordKind } from "./record-kind.ts";
import {
  consumeCssLexical,
  startCssQuoteOrComment,
  type CssLexicalState,
} from "./structure-boundaries.ts";

/** Source or provider lookup scope for a record reference. */
export type ReferenceScope =
  | {
      /** Lookup across the consumer's workspace sources. */
      kind: "workspace";
    }
  | {
      /** Lookup in one workspace source. */
      kind: "source";
      /** Portable key identifying the workspace source. */
      sourceKey: string;
    }
  | {
      /** Lookup in a registered provider's sources. */
      kind: "provider";
      /** Consumer-side identifier of the provider. */
      providerId: string;
      /** Optional portable key restricting the lookup to one provider source. */
      sourceKey?: string;
    };

/** Member types accepted after a record reference. */
export type ReferenceMemberKind =
  | "modifier"
  | "part"
  | "wrapper"
  | "state"
  | "pseudo-element"
  | "csspart"
  | "slot"
  | "property"
  | "token"
  | "function"
  | "keyframes"
  | "layer"
  | "media"
  | "supports"
  | "container"
  | "scope";

/** A source-preserving structured record reference. */
export interface CssDocReference {
  /** Lookup scope, independent of the current machine's file paths. */
  scope: ReferenceScope;
  /** Optional record-kind qualifier. */
  kind?: CssRecordKind;
  /** Canonical record name. */
  name: string;
  /** Optional typed member and its authored CSS subject, including surrounding whitespace. */
  member?: {
    /** Surface type selected by the reference. */
    kind: ReferenceMemberKind;
    /** Authored CSS subject, including surrounding whitespace. */
    subject: string;
  };
}

/** Result of parsing a record reference. */
export type ReferenceParseResult =
  | {
      /** True when the reference framing and identity syntax are valid. */
      ok: true;
      /** Parsed reference with its authored member subject preserved. */
      reference: CssDocReference;
    }
  | {
      /** False when the reference cannot be parsed. */
      ok: false;
      /** Invalid reference syntax, source key, or provider identifier. */
      error: "invalid-reference" | "invalid-source-key" | "invalid-provider-id";
    };

/** A lowercase hyphenated path segment. */
const DESTINATION_SEGMENT: RegExp = /^[a-z0-9]+(?:-[a-z0-9]+)*$/u;
/** Windows numbered device names aren't portable output path segments. */
const NUMBERED_RESERVED_DESTINATION: RegExp = /^(?:com|lpt)[1-9]$/u;
/** Windows device names aren't portable output path segments. */
const RESERVED_DESTINATIONS: ReadonlySet<string> = new Set(["con", "nul", "prn", "aux"]);

/**
 * Whether a file or directory segment uses a Windows-reserved device name.
 *
 * @param segment - File or directory name, including any extension.
 * @returns Whether Windows reserves the segment.
 */
export function isReservedOutputName(segment: string): boolean {
  const base = segment.split(".")[0].toLowerCase();
  return RESERVED_DESTINATIONS.has(base) || NUMBERED_RESERVED_DESTINATION.test(base);
}

/** Bounded cache of destination reference syntax, independent of mutable destination maps. */
const destinationReferences = new Map<string, ReferenceParseResult>();
/** Maximum number of cached destination references. */
const DESTINATION_REFERENCE_CACHE_LIMIT = 512;
/** Avoid retaining unusually large authored keys. */
const MAX_CACHED_DESTINATION_REFERENCE_LENGTH = 2048;

/** Reuses parsed references without retaining unusually large authored keys. */
function destinationReference(input: string): ReferenceParseResult {
  if (input.length > MAX_CACHED_DESTINATION_REFERENCE_LENGTH) return parseReference(input);
  let parsed = destinationReferences.get(input);
  if (parsed === undefined) {
    parsed = parseReference(input);
    if (destinationReferences.size >= DESTINATION_REFERENCE_CACHE_LIMIT) {
      const oldest = destinationReferences.keys().next().value;
      if (oldest !== undefined) destinationReferences.delete(oldest);
    }
    destinationReferences.set(input, parsed);
  }
  return parsed;
}

/** Whether an explicit output destination has portable, extensionless path segments. */
export function isValidOutputDestination(value: string): boolean {
  return value
    .split("/")
    .every((segment) => DESTINATION_SEGMENT.test(segment) && !isReservedOutputName(segment));
}

/**
 * Resolve a record's configured output slug, falling back to its name.
 *
 * @param entry - Record identity to match.
 * @param destinations - Authored reference-to-slug mappings, checked in insertion order.
 * @param origin - Provider identity when the record belongs to a provider rather than the workspace.
 * @returns The first matching destination or the record name.
 */
export function resolveEntryDestination(
  entry: { name: string; kind: CssRecordKind; source?: { file?: string } },
  destinations: Readonly<Record<string, string>> | undefined,
  origin: { providerId?: string } = {},
): string {
  for (const [reference, configured] of Object.entries(destinations ?? {})) {
    const parsed = destinationReference(reference);
    if (
      parsed.ok &&
      parsed.reference.member === undefined &&
      parsed.reference.name === entry.name &&
      (parsed.reference.kind === undefined || parsed.reference.kind === entry.kind) &&
      destinationScopeMatches(parsed.reference.scope, entry.source?.file, origin.providerId)
    ) {
      return configured;
    }
  }
  return entry.name;
}

/** Matches only explicitly known source and provider provenance. */
function destinationScopeMatches(
  scope: ReferenceScope,
  sourceFile: string | undefined,
  providerId: string | undefined,
): boolean {
  if (scope.kind === "workspace") return providerId === undefined;
  if (scope.kind === "source") return providerId === undefined && scope.sourceKey === sourceFile;
  return (
    scope.providerId === providerId &&
    (scope.sourceKey === undefined || scope.sourceKey === sourceFile)
  );
}

/** Matches dotted record names composed of word characters and hyphens. */
const RECORD_NAME = /^[\w-]+(?:\.[\w-]+)*$/u;
/** Validates provider identifiers against the shared lowercase hyphenated-name pattern. */
const PROVIDER_ID = LOWERCASE_HYPHENATED_NAME;
/** Recognizes a Windows drive-rooted source path. */
const DRIVE_ROOT: RegExp = /^[A-Za-z]:\//u;
/** Lists the member kinds accepted in structured record references. */
const MEMBER_KINDS: readonly ReferenceMemberKind[] = [
  "modifier",
  "part",
  "wrapper",
  "state",
  "pseudo-element",
  "csspart",
  "slot",
  "property",
  "token",
  "function",
  "keyframes",
  "layer",
  "media",
  "supports",
  "container",
  "scope",
];

/** Parses and validates a portable workspace source key. */
function sourceKey(text: string): string | undefined {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch (error) {
    if (error instanceof SyntaxError) return undefined;
    throw error;
  }
  return isPortableSourceKey(value) ? value : undefined;
}

/** Rejects absolute, traversing, and otherwise non-portable source keys. */
export function isPortableSourceKey(value: unknown): value is string {
  if (typeof value !== "string" || !value) return false;
  if (
    value.startsWith(FORWARD_SLASH_CHAR) ||
    value.includes(BACKSLASH_CHAR) ||
    DRIVE_ROOT.exec(value) !== null ||
    value.split(FORWARD_SLASH_CHAR).some((part) => !part || part === "." || part === "..")
  ) {
    return false;
  }
  return !hasControlCharacters(value);
}

/** Finds the closing parenthesis of a reference qualifier, respecting quoted text. */
function qualifierEnd(text: string, start: number): number | undefined {
  let quoted = false;
  let escaped = false;
  for (let i = start; i < text.length; i++) {
    const char = text[i];
    if (escaped) escaped = false;
    else if (char === BACKSLASH_CHAR && quoted) escaped = true;
    else if (char === QUOTE_DOUBLE_CHAR) quoted = !quoted;
    else if (!quoted && char === PAREN_CLOSE_CHAR) return i;
  }
  return undefined;
}

/** Returns the matching opener for a closing delimiter. */
function expectedOpener(char: string): string | undefined {
  if (char === PAREN_CLOSE_CHAR) return PAREN_OPEN_CHAR;
  if (char === BRACKET_CLOSE_CHAR) return BRACKET_OPEN_CHAR;
  if (char === BRACE_CLOSE_CHAR) return BRACE_OPEN_CHAR;
  return undefined;
}

/** Updates nested member delimiters and reports mismatches or completion. */
function updateMemberDelimiters(char: string, stack: string[]): "mismatch" | "closed" | undefined {
  if (char === PAREN_OPEN_CHAR || char === BRACKET_OPEN_CHAR || char === BRACE_OPEN_CHAR) {
    stack.push(char);
    return undefined;
  }
  const expected = expectedOpener(char);
  if (!expected) return undefined;
  if (stack.pop() !== expected) return "mismatch";
  return stack.length === 0 ? "closed" : undefined;
}

/** Parses a typed member suffix and preserves its authored CSS subject. */
function memberReference(text: string): CssDocReference["member"] | undefined {
  const open = text.indexOf(PAREN_OPEN_CHAR);
  if (open < 1) return undefined;
  const kind = MEMBER_KINDS.find((item) => item === text.slice(0, open));
  if (!kind) return undefined;
  const close = memberClosingParen(text, open);
  if (close === undefined || close !== text.length - 1) return undefined;
  const subject = text.slice(open + 1, close);
  if (!subject.trim() && kind !== "slot" && kind !== "scope") return undefined;
  return { kind, subject };
}

/** Finds the balanced closing parenthesis of a member subject. */
function memberClosingParen(text: string, open: number): number | undefined {
  const stack = [PAREN_OPEN_CHAR];
  const state: CssLexicalState = { comment: false, escaped: false };
  for (let i = open + 1; i < text.length; i++) {
    const char = text[i];
    const consumed = consumeCssLexical(text, i, state) || startCssQuoteOrComment(text, i, state);
    if (consumed) {
      i += consumed - 1;
      continue;
    }
    const delimiter = updateMemberDelimiters(char, stack);
    if (delimiter === "mismatch") return undefined;
    if (delimiter === "closed") return i;
  }
  return undefined;
}

/** Stores a parsed lookup scope with its remaining record-reference text. */
type ScopeResult =
  | { ok: true; scope: ReferenceScope; text: string }
  | { ok: false; error: "invalid-reference" | "invalid-source-key" | "invalid-provider-id" };

/** Validates a source qualifier and constructs its lookup scope. */
function sourceReferenceScope(argument: string, text: string): ScopeResult {
  const key = sourceKey(argument);
  if (key === undefined) return { ok: false, error: "invalid-source-key" };
  return { ok: true, scope: { kind: "source", sourceKey: key }, text };
}

/** Validates a provider qualifier and optional source key. */
function providerReferenceScope(argument: string, text: string): ScopeResult {
  const comma = argument.indexOf(",");
  const id = (comma === -1 ? argument : argument.slice(0, comma)).trim();
  if (!PROVIDER_ID.test(id)) return { ok: false, error: "invalid-provider-id" };
  if (comma === -1) return { ok: true, scope: { kind: "provider", providerId: id }, text };
  const key = sourceKey(argument.slice(comma + 1).trim());
  if (key === undefined) return { ok: false, error: "invalid-source-key" };
  return { ok: true, scope: { kind: "provider", providerId: id, sourceKey: key }, text };
}

/** Parses an optional source or provider qualifier from a reference target. */
function referenceScope(text: string): ScopeResult {
  const sourcePrefix = `source${PAREN_OPEN_CHAR}`;
  const providerPrefix = `provider${PAREN_OPEN_CHAR}`;
  if (!text.startsWith(sourcePrefix) && !text.startsWith(providerPrefix)) {
    return { ok: true, scope: { kind: "workspace" }, text };
  }
  const provider = text.startsWith(providerPrefix);
  const prefix = provider ? providerPrefix : sourcePrefix;
  const close = qualifierEnd(text, prefix.length);
  if (close === undefined || text.slice(close + 1, close + 3) !== COLON_CHAR.repeat(2)) {
    return { ok: false, error: "invalid-reference" };
  }
  const argument = text.slice(prefix.length, close).trim();
  const rest = text.slice(close + 3);
  return provider ? providerReferenceScope(argument, rest) : sourceReferenceScope(argument, rest);
}

/** Stores a validated record kind and canonical record name. */
type RecordIdentity = { kind?: CssRecordKind; name: string };

/** Parses and validates the record identity under its lookup scope. */
function recordIdentity(record: string, scope: ReferenceScope): RecordIdentity | undefined {
  const colon = record.indexOf(COLON_CHAR);
  const name = colon === -1 ? record : record.slice(colon + 1);
  const kind = colon === -1 ? undefined : record.slice(0, colon);
  if (
    !RECORD_NAME.test(name) ||
    (kind !== undefined && !isCssRecordKind(kind)) ||
    (scope.kind !== "workspace" && kind === undefined)
  ) {
    return undefined;
  }
  return { ...(kind === undefined ? {} : { kind }), name };
}

/**
 * Parse the shared record-reference shape, retaining member subjects for CSS-aware matching.
 *
 * This checks reference framing and identity syntax, not the CSS grammar of a member subject.
 *
 * @param input - Authored reference target.
 * @returns A structured reference or an explicit syntax error.
 */
export function parseReference(input: string): ReferenceParseResult {
  const scoped = referenceScope(input.trim());
  if (!scoped.ok) return scoped;
  const { text, scope } = scoped;
  const hash = text.indexOf(POUND_CHAR);
  const record = hash === -1 ? text : text.slice(0, hash);
  const identity = recordIdentity(record, scope);
  if (!identity) return { ok: false, error: "invalid-reference" };
  const member = hash === -1 ? undefined : memberReference(text.slice(hash + 1));
  if (hash !== -1 && !member) return { ok: false, error: "invalid-reference" };
  return {
    ok: true,
    reference: {
      scope,
      ...identity,
      ...(member ? { member } : {}),
    },
  };
}

/** Source modifier and target references from an `@affects` header. */
export interface AffectsHeader {
  /** CSS selector subject of a modifier on the current record. */
  source: string;
  /** Authored record or member references in source order. */
  targets: string[];
}

/** Splits references only at commas outside CSS strings and nested delimiters. */
function splitReferenceTargets(text: string): string[] | undefined {
  const targets: string[] = [];
  const stack: string[] = [];
  const state: CssLexicalState = { comment: false, escaped: false };
  let start = 0;
  for (let index = 0; index < text.length; index++) {
    const consumed =
      consumeCssLexical(text, index, state) || startCssQuoteOrComment(text, index, state);
    if (consumed) {
      index += consumed - 1;
      continue;
    }
    const char = text[index];
    if (char === "," && stack.length === 0) {
      targets.push(text.slice(start, index).trim());
      start = index + 1;
    } else if (updateMemberDelimiters(char, stack) === "mismatch") {
      return undefined;
    }
  }
  targets.push(text.slice(start).trim());
  return referenceTargetsResult(targets, stack, state);
}

/** Validates delimiter and lexical state after reference targets are split. */
function referenceTargetsResult(
  targets: string[],
  stack: string[],
  state: CssLexicalState,
): string[] | undefined {
  if (
    stack.length > 0 ||
    state.comment ||
    state.quote ||
    state.escaped ||
    targets.some((target) => !target)
  ) {
    return undefined;
  }
  return targets;
}

/**
 * Parse a comma-separated list of record references without resolving it.
 *
 * @param input - Authored record reference list.
 * @returns Authored references, or undefined when framing or an identity is invalid.
 */
export function parseRecordReferenceList(input: string): string[] | undefined {
  const targets = splitReferenceTargets(input);
  if (!targets) return undefined;
  return targets.every((target) => {
    const parsed = parseReference(target);
    return parsed.ok && parsed.reference.member === undefined;
  })
    ? targets
    : undefined;
}

/**
 * Parse an effects header without resolving its source or targets.
 *
 * @param input - Text after `@affects`, excluding the prose divider.
 * @returns The authored source and targets, or `undefined` for malformed framing.
 */
export function parseAffectsHeader(input: string): AffectsHeader | undefined {
  const text = input.trim();
  const prefix = "modifier(";
  if (!text.startsWith(prefix)) return undefined;
  const open = prefix.length - 1;
  const close = memberClosingParen(text, open);
  if (close === undefined) return undefined;
  const source = text.slice(open + 1, close).trim();
  const tail = text.slice(close + 1).trimStart();
  if (!source || !tail.startsWith("->")) return undefined;
  const targets = splitReferenceTargets(tail.slice(2).trim());
  return targets ? { source, targets } : undefined;
}
