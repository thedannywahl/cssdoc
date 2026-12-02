import { createHash } from "node:crypto";

import {
  AUTHOR_RULE_NAMES,
  type AuthorRuleId,
  blockSourceRange,
  collectDocCommentBlocks,
  CssDocConfiguration,
  CssDocTagDefinition,
  type DocCommentBlock,
  RECORD_TAGS,
} from "@cssdoc/core/lite";
import {
  matchSelectorSubject,
  modifiersMatchingSelector,
  selectorKey,
} from "@cssdoc/core/selectors";
import { createIndex, memberKey, type AuthoredDocTag } from "@cssdoc/index";
import { highlightDirectives, lintModel } from "@cssdoc/providers";
import {
  CSSDOC_ALIAS_ANNOTATION,
  CSSDOC_DEPRECATED_ANNOTATION,
  CSSDOC_EXAMPLE_LABEL,
  CSSDOC_LEGACY_INLINE_LINK,
} from "@cssdoc/regex";
import type { ErrorObject } from "ajv";
import {
  applyEdits,
  createScanner,
  findNodeAtLocation,
  modify,
  parse,
  parseTree,
  printParseErrorCode,
  type Edit,
  type JSONPath,
  type ParseError,
} from "jsonc-parser";
import { parse as parsePostcss, type AtRule } from "postcss";

import packageMetadata from "../package.json" with { type: "json" };
import { validateRawConfigSchema } from "./CssDocConfigFile.ts";

/** Legacy authoring rules renamed without changing their scope. */
const LEGACY_RULE_ALIASES: Readonly<Record<string, AuthorRuleId>> = {
  "private-member-orphaned": "restricted-member-outside-structure",
};

/** Legacy authoring rules replaced by a rule scoped to specific authored tags. */
const LEGACY_SCOPED_RULE_ALIASES: Readonly<
  Record<string, { rule: AuthorRuleId; tags: readonly string[] }>
> = {
  "name-not-in-css": { rule: "surface-not-found", tags: ["modifier", "part"] },
  "undocumented-modifier": { rule: "undocumented-surface", tags: ["modifier"] },
  "undocumented-part": { rule: "undocumented-surface", tags: ["part"] },
  "undocumented-css-part": { rule: "undocumented-surface", tags: ["csspart"] },
  "member-of-unknown-component": { rule: "reference-not-found", tags: ["memberOf"] },
  "members-unknown-component": { rule: "reference-not-found", tags: ["member"] },
  "affects-unknown-component": { rule: "reference-not-found", tags: ["affects"] },
  "structure-unknown-record": { rule: "reference-not-found", tags: ["structure"] },
  "structure-ambiguous-record": { rule: "ambiguous-reference", tags: ["structure"] },
};

/** Legacy source versions accepted by the config and source migrators. */
export type CssDocConfigSourceVersion = "0.18.x" | "0.19.x" | "0.20.x";

/** Checks a migration source version without accepting unsupported historical releases. */
export function isCssDocConfigSourceVersion(value: unknown): value is CssDocConfigSourceVersion {
  return value === "0.18.x" || value === "0.19.x" || value === "0.20.x";
}

/** Rejects unsupported versions even when called from untyped JavaScript. */
export function assertCssDocConfigSourceVersion(
  value: unknown,
): asserts value is CssDocConfigSourceVersion {
  if (!isCssDocConfigSourceVersion(value)) {
    throw new TypeError("Supported migration source versions are 0.18.x, 0.19.x, and 0.20.x.");
  }
}

/** Issue codes allowed in the version 1 migration report format. */
const MIGRATION_REPORT_ISSUE_CODES = {
  "ambiguous-legacy-syntax": true,
  "unsupported-legacy-syntax": true,
  "conflicting-declarations": true,
  "unsupported-config-setting": true,
  "ambiguous-rule-mapping": true,
  "dynamic-host-config": true,
  "manual-integration-update": true,
  "file-changed": true,
  "file-missing": true,
  "file-moved": true,
  "file-read-failed": true,
  "file-write-failed": true,
  "report-missing": true,
  "report-invalid": true,
  "report-version-unsupported": true,
  "report-write-failed": true,
  "journal-invalid": true,
  "journal-write-failed": true,
} as const;

/** Validates the label list carried by a legacy 0.20.x example header. */
const LEGACY_EXAMPLE_LABEL_LIST = new RegExp(
  String.raw`^${CSSDOC_EXAMPLE_LABEL.source}(?:[ \t]*,[ \t]*${CSSDOC_EXAMPLE_LABEL.source})*$`,
  "u",
);

/** Stable issue codes allowed in persisted migration reports. */
export type CssDocConfigMigrationIssueCode = keyof typeof MIGRATION_REPORT_ISSUE_CODES;

/** Source range for a config migration issue, using UTF-16 offsets. */
export interface CssDocConfigMigrationRange {
  /** Inclusive source offset. */
  start: number;
  /** Exclusive source offset. */
  end: number;
}

/** An unresolved config migration decision. */
export interface CssDocConfigMigrationIssue {
  /** Stable identifier derived from the file, code, range, and reason. */
  id: string;
  /** Broad issue category. */
  code: CssDocConfigMigrationIssueCode;
  /** Source range when the issue maps to authored JSONC. */
  range?: CssDocConfigMigrationRange;
  /** Actionable explanation of the unresolved conversion. */
  reason: string;
}

/** Per-file outcome returned by the config migration API. */
export interface CssDocConfigMigrationFile {
  /** Project-relative path supplied by the caller. */
  path: string;
  /** Final migration status for this file. */
  status: "migrated" | "unchanged" | "needs-review";
  /** SHA-256 of the original file contents. */
  beforeSha256: string;
  /** SHA-256 of the proposed file contents. */
  afterSha256: string;
  /** Unresolved conversions that need author review. */
  issues: readonly CssDocConfigMigrationIssue[];
  /** Descriptions of deterministic rewrites applied to the file. */
  changes?: readonly string[];
  /** Snapshot of inherited structure policy used to reproduce a pending migration. */
  structureIgnoreContext?: {
    inherited: readonly string[];
    dependencies: ReadonlyArray<{ id: string; sha256: string }>;
  };
  /** Original additive structure-ignore operation, used when a later run migrates dependents. */
  legacyStructureIgnore?: { kind: "none" | "reset" } | { kind: "add"; patterns: readonly string[] };
}

/** Versioned report data for one config migration. */
export interface CssDocConfigMigrationReport {
  /** Independent migration report format version. */
  reportVersion: 1;
  /** Explicit legacy config version being migrated. */
  sourceVersion: CssDocConfigSourceVersion;
  /** Target config version. */
  targetVersion: "1.0";
  /** Config file migration outcome. */
  files: readonly CssDocConfigMigrationFile[];
}

/** Result of migrating one config's source text. */
export interface CssDocConfigMigrationResult {
  /** Proposed JSONC contents; unresolved issues do not discard safe edits. */
  content: string;
  /** Structured migration report for the input config. */
  report: CssDocConfigMigrationReport;
}

/** Options for migrating one config's source text. */
export interface CssDocConfigMigrationOptions {
  /** Explicitly identifies the config's source version. */
  sourceVersion: CssDocConfigSourceVersion;
  /** Project-relative path used in the migration report and issue IDs. */
  path: string;
  /** Prior outcome for this file, used to preserve and resume migration state. */
  previousFile?: CssDocConfigMigrationFile;
  /** Effective legacy structure-ignore list inherited by this file, when the extends chain is known. */
  inheritedStructureIgnore?: readonly string[];
  /** Reason the inherited list could not be resolved, when available. */
  structureIgnoreContextError?: string;
  /** Hashes authorized for selected dependencies by the migration journal. */
  dependencyStates?: ReadonlyMap<string, readonly string[]>;
}

/** Options for migrating CSS suppression directives. */
export type CssDocDirectiveMigrationOptions = CssDocConfigMigrationOptions;

/** Host whose static JSON configuration contains cssdoc rule options. */
export interface CssDocHostConfigMigrationOptions extends CssDocConfigMigrationOptions {
  host: "eslint" | "stylelint";
}

/** Author-confirmed edits and updated source locations for one report entry. */
export interface CssDocConfigMigrationResolution {
  /** Project-relative path of the reviewed config. */
  path: string;
  /** Current file contents after the author applied the reviewed resolution. */
  content: string;
  /** Issue IDs explicitly resolved by the author. */
  resolvedIssueIds: readonly string[];
  /** New range, or null when no range applies, for every issue that remains unresolved. */
  issueRanges: Readonly<Record<string, CssDocConfigMigrationRange | null>>;
}

/** Matches a lowercase SHA-256 digest. */
const SHA256: RegExp = /^[a-f\d]{64}$/u;
/** Matches supported static host-config extensions. */
const HOST_CONFIG_JSON_PATH: RegExp = /\.jsonc?$/iu;
/** Matches the legacy comma-separated member-name list. */
const LEGACY_MEMBER_NAMES: RegExp = /^[\w-]+(?:\s*,\s*[\w-]+)*$/u;
/** Matches a legacy trailing positional surface name. */
const LEGACY_SURFACE_ALIAS: RegExp = /(?<!\s)\s+[\w-]+$/u;
/** A final combinator belongs to the selector, not to an alias. */
const LEGACY_TRAILING_COMBINATOR: RegExp = /[>~+]\s*$/u;
/** Identifies modifier flags that the legacy parser recognized at the start of prose. */
const LEGACY_MODIFIER_FLAG: RegExp = /^@(?:interaction|global)\b/u;
/** Matches a supported nested @member prelude with its legacy trailing restriction marker. */
const LEGACY_STRUCTURE_MEMBER_ARGUMENT: RegExp =
  /^[\w-]+(?::[\w-]+)?(?::(?:one-or-more|more):max-\d+|:max-\d+|:(?:optional|opt|many|one-or-more|more))?\s+private$/u;
/** Matches numeric segments in a JSON pointer. */
const INTEGER_PATH: RegExp = /^\d+$/u;
/** Legacy prose tags with direct 1.0 remark-kind replacements. */
const LEGACY_REMARK_TAGS: Readonly<Record<string, string>> = {
  usage: "usage",
  compat: "compat",
  a11y: "a11y",
  accessibility: "a11y",
  see: "see",
  todo: "todo",
};
/** Legacy prose-only tags that only need the 1.0 divider. */
const LEGACY_DIVIDER_TAGS: ReadonlySet<string> = new Set(["deprecated"]);

/** Legacy synonyms replaced by their canonical 1.0 names. */
const LEGACY_TAG_RENAMES: Readonly<Record<string, string>> = {
  category: "group",
  noextend: "preventExtensions",
  cssproperty: "property",
  tokens: "token",
  animation: "keyframes",
  responsive: "media",
};
/** Tags whose replacement can't carry the same tag-scoped rule settings. */
const LEGACY_REMOVED_TAG_SETTINGS: ReadonlySet<string> = new Set([
  "summary",
  "visibility",
  "defaultvalue",
  "privateremarks",
  "usage",
  "compat",
  "a11y",
  "accessibility",
  "see",
  "todo",
  "interaction",
  "alias",
  "annotations",
]);
/** Registered authoring rules used to identify unknown directive names. */
const AUTHOR_RULE_NAME_SET: ReadonlySet<string> = new Set(AUTHOR_RULE_NAMES);
/** Exact legacy directive renames, indexed without inherited object properties. */
const DIRECTIVE_RULE_RENAMES = new Map(Object.entries(LEGACY_RULE_ALIASES));
/** Built-in tags that open a documented record. */
const RECORD_TAG_NAME_SET: ReadonlySet<string> = new Set(Object.keys(RECORD_TAGS));

/** Hashes source or proposed content for migration provenance. */
function sha256(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

/** Returns a JSONC node's source range when it exists. */
function sourceRange(source: string, path: JSONPath): CssDocConfigMigrationRange | undefined {
  const tree = parseTree(source);
  const node = tree ? findNodeAtLocation(tree, path) : undefined;
  return node ? { start: node.offset, end: node.offset + node.length } : undefined;
}

/** Returns the source range of an object's key rather than its value. */
function sourceKeyRange(source: string, path: JSONPath): CssDocConfigMigrationRange | undefined {
  const key = path.at(-1);
  if (typeof key !== "string") return undefined;
  const tree = parseTree(source);
  const parent = tree ? findNodeAtLocation(tree, path.slice(0, -1)) : undefined;
  const property = parent?.children?.find(
    (child) => child.type === "property" && child.children?.[0]?.value === key,
  );
  const node = property?.children?.[0];
  return node ? { start: node.offset, end: node.offset + node.length } : undefined;
}

/** Applies a JSONC edit while retaining comments and surrounding formatting. */
function setValue(source: string, path: JSONPath, value: unknown): string {
  const eol = source.includes("\r\n") ? "\r\n" : "\n";
  return applyEdits(
    source,
    modify(source, path, value, {
      formattingOptions: { insertSpaces: true, tabSize: 2, eol },
    }),
  );
}

/** Removes one JSONC value while preserving comments and surrounding formatting. */
function removeValue(source: string, path: JSONPath): string {
  const withoutTrailingComma = removeTrailingCommaAfterLastProperty(source, path);
  const eol = source.includes("\r\n") ? "\r\n" : "\n";
  const edits = modify(withoutTrailingComma, path, undefined, {
    formattingOptions: { insertSpaces: true, tabSize: 2, eol },
  });
  return applyEdits(withoutTrailingComma, preserveEditedComments(withoutTrailingComma, edits, eol));
}

/** Lists comments as lexical tokens so strings that resemble comments aren't moved. */
function jsoncComments(text: string): string[] {
  const scanner = createScanner(text);
  const comments: string[] = [];
  while (scanner.getPosition() < text.length) {
    scanner.scan();
    const offset = scanner.getTokenOffset();
    const raw = text.slice(offset, offset + scanner.getTokenLength());
    if (raw.startsWith("//") || raw.startsWith("/*")) comments.push(raw);
  }
  return comments;
}

/** Retains comments discarded by jsonc-parser when it deletes a property and its surrounding trivia. */
function preserveEditedComments(source: string, edits: Edit[], eol: string): Edit[] {
  return edits.map((edit) => {
    const remaining = jsoncComments(edit.content);
    const lost = jsoncComments(source.slice(edit.offset, edit.offset + edit.length)).filter(
      (comment) => {
        const index = remaining.indexOf(comment);
        if (index === -1) return true;
        remaining.splice(index, 1);
        return false;
      },
    );
    if (lost.length === 0) return edit;
    return { ...edit, content: `${edit.content}${eol}${lost.join(eol)}${eol}` };
  });
}

/** Removes a JSONC object's trailing comma before deleting its last property. */
function removeTrailingCommaAfterLastProperty(source: string, path: JSONPath): string {
  const key = path.at(-1);
  if (typeof key !== "string") return source;
  const tree = parseTree(source, undefined, { allowTrailingComma: true });
  if (!tree) return source;
  const parent = findNodeAtLocation(tree, path.slice(0, -1));
  const property = parent?.children?.find(
    (child) => child.type === "property" && child.children?.[0]?.value === key,
  );
  if (parent?.type !== "object" || property === undefined || parent.children?.at(-1) !== property) {
    return source;
  }
  const closeOffset = parent.offset + parent.length - 1;
  const commaOffset = trailingCommaOffset(source, property.offset + property.length, closeOffset);
  return commaOffset === undefined
    ? source
    : `${source.slice(0, commaOffset)}${source.slice(commaOffset + 1)}`;
}

/** Finds a comma token in an object's trailing trivia. */
function trailingCommaOffset(
  source: string,
  startOffset: number,
  closeOffset: number,
): number | undefined {
  const scanner = createScanner(source);
  scanner.setPosition(startOffset);
  let commaOffset: number | undefined;
  while (scanner.getPosition() < closeOffset) {
    scanner.scan();
    const tokenOffset = scanner.getTokenOffset();
    if (source.slice(tokenOffset, tokenOffset + scanner.getTokenLength()) === ",") {
      commaOffset = tokenOffset;
    }
  }
  return commaOffset;
}

/** Extracts a source range from an Ajv instance path and additional-property name. */
function validationPath(error: ErrorObject): JSONPath {
  const path = error.instancePath
    .split("/")
    .slice(1)
    .map((part) => part.replaceAll("~1", "/").replaceAll("~0", "~"));
  const params: unknown = error.params;
  const additionalProperty =
    isRecord(params) && typeof params.additionalProperty === "string"
      ? params.additionalProperty
      : undefined;
  if (typeof additionalProperty === "string") path.push(additionalProperty);
  return path.map((part) => (INTEGER_PATH.test(part) ? Number(part) : part));
}

/** Builds a stable issue record for a particular file and source range. */
function migrationIssue(
  path: string,
  code: CssDocConfigMigrationIssueCode,
  reason: string,
  range?: CssDocConfigMigrationRange,
): CssDocConfigMigrationIssue {
  const identity = `${path}\0${code}\0${range?.start ?? ""}\0${reason}`;
  return {
    id: `config-${createHash("sha256").update(identity).digest("hex").slice(0, 16)}`,
    code,
    ...(range ? { range } : {}),
    reason,
  };
}

/** Adds issues for settings that the target config schema cannot represent. */
function validateMigratedConfig(
  content: string,
  path: string,
  issues: CssDocConfigMigrationIssue[],
): void {
  const errors: ParseError[] = [];
  const value: unknown = parse(content, errors, { allowTrailingComma: true });
  if (errors.length > 0) return;
  if (validateRawConfigSchema(value)) return;
  reportUnsupportedConfigSchemaErrors(content, path, issues);
}

/** Converts target-schema failures into source-mapped migration issues. */
function reportUnsupportedConfigSchemaErrors(
  content: string,
  path: string,
  issues: CssDocConfigMigrationIssue[],
): void {
  for (const error of validateRawConfigSchema.errors ?? []) {
    const location = validationPath(error);
    const range = sourceRange(content, location);
    const additionalProperty =
      error.keyword === "additionalProperties" &&
      isRecord(error.params) &&
      typeof error.params.additionalProperty === "string";
    const setting = location.length > 0 ? location.join(".") : "config";
    issues.push(
      migrationIssue(
        path,
        "unsupported-config-setting",
        `${setting}: ${error.message ?? "is not supported by configVersion 1"}`,
        additionalProperty ? (sourceKeyRange(content, location) ?? range) : range,
      ),
    );
  }
}

/** Converts deterministic legacy section names without changing their order. */
function migrateSectionOrder(
  content: string,
  path: string,
  issues: CssDocConfigMigrationIssue[],
): string {
  const errors: ParseError[] = [];
  const value: unknown = parse(content, errors, { allowTrailingComma: true });
  if (errors.length > 0 || !isRecord(value)) return content;
  const { render } = value;
  if (!isRecord(render) || !Array.isArray(render.sectionOrder)) return content;
  const order: unknown[] = render.sectionOrder;
  const demoIndex = order.indexOf("demo");
  const examplesIndex = order.indexOf("examples");
  reportDemoSectionIssues(content, path, issues, demoIndex, examplesIndex);
  const sections = order.map((section) => migrateSectionName(section));
  const migrated =
    demoIndex === -1 || examplesIndex === -1
      ? sections
      : sections.filter((_, index) => order[index] !== "demo" || index === examplesIndex);
  return migrated.some((section, index) => section !== order[index])
    ? setValue(content, ["render", "sectionOrder"], migrated)
    : content;
}

/** Converts retained legacy section names into their 1.0 remark-kind keys. */
function migrateSectionName(section: unknown): unknown {
  if (section === "usage") return "remarks:usage";
  if (section === "compat") return "remarks:compat";
  if (section === "accessibility") return "remarks:a11y";
  if (section === "see") return "remarks:see";
  return section;
}

/** Reports ambiguous legacy demo ordering. */
function reportDemoSectionIssues(
  content: string,
  path: string,
  issues: CssDocConfigMigrationIssue[],
  demoIndex: number,
  examplesIndex: number,
): void {
  if (demoIndex !== -1 && examplesIndex === -1) {
    issues.push(
      migrationIssue(
        path,
        "ambiguous-legacy-syntax",
        "render.sectionOrder includes `demo` without `examples`; review whether migrating demos to the examples section should expose other examples.",
        sourceRange(content, ["render", "sectionOrder", demoIndex]),
      ),
    );
  }
  if (demoIndex !== -1 && examplesIndex !== -1 && demoIndex !== examplesIndex) {
    issues.push(
      migrationIssue(
        path,
        "ambiguous-legacy-syntax",
        "render.sectionOrder placed `demo` separately from `examples`; merging them changes relative section placement.",
        sourceRange(content, ["render", "sectionOrder", demoIndex]),
      ),
    );
  }
}

/** Narrows JSON objects parsed from JSONC without asserting their shape. */
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Rejects unrecognized fields instead of silently dropping persisted migration data. */
export function hasOnlyMigrationRecordKeys(
  record: Record<string, unknown>,
  allowed: readonly string[],
): boolean {
  return Object.keys(record).every((key) => allowed.includes(key));
}

/** Narrows a persisted issue code to the version 1 vocabulary. */
function isMigrationIssueCode(value: string): value is CssDocConfigMigrationIssueCode {
  return Object.hasOwn(MIGRATION_REPORT_ISSUE_CODES, value);
}

/** Narrows a non-empty string field from persisted migration data. */
function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.length > 0;
}

/** Narrows a source range from persisted migration data. */
function isMigrationRange(value: unknown): value is CssDocConfigMigrationRange {
  if (!isRecord(value) || !hasOnlyMigrationRecordKeys(value, ["start", "end"])) return false;
  const { start, end } = value;
  return (
    typeof start === "number" &&
    Number.isInteger(start) &&
    start >= 0 &&
    typeof end === "number" &&
    Number.isInteger(end) &&
    end >= start
  );
}

/** Narrows a serialized report path to a project-relative POSIX path. */
export function isMigrationProjectRelativePath(value: unknown): value is string {
  return (
    isNonEmptyString(value) &&
    !value.startsWith("/") &&
    value[1] !== ":" &&
    !value.includes("\\") &&
    !value.split("/").includes("..")
  );
}

/** Narrows a persisted file status to the version 1 vocabulary. */
function isMigrationFileStatus(value: unknown): value is CssDocConfigMigrationFile["status"] {
  return value === "migrated" || value === "unchanged" || value === "needs-review";
}

/** Checks whether hashes and unresolved issues agree with the reported file status. */
function hasConsistentFileStatus(
  status: CssDocConfigMigrationFile["status"],
  beforeSha256: string,
  afterSha256: string,
  issueCount: number,
): boolean {
  const sameHash = beforeSha256 === afterSha256;
  return (
    (status === "migrated" && !sameHash && issueCount === 0) ||
    (status === "unchanged" && sameHash && issueCount === 0) ||
    (status === "needs-review" && issueCount > 0)
  );
}

/** Validates one persisted migration issue without coercing malformed report data. */
function parseMigrationIssue(value: unknown, filePath: string): CssDocConfigMigrationIssue {
  if (!isRecord(value) || !hasOnlyMigrationRecordKeys(value, ["id", "code", "range", "reason"])) {
    throw new TypeError(`Invalid migration issue in ${filePath}.`);
  }
  const { id, code, range, reason } = value;
  if (!isNonEmptyString(id) || typeof code !== "string" || !isMigrationIssueCode(code)) {
    throw new TypeError(`Invalid migration issue fields in ${filePath}.`);
  }
  if (!isNonEmptyString(reason)) {
    throw new TypeError(`Invalid migration issue fields in ${filePath}.`);
  }
  if (range === undefined) return { id, code, reason };
  if (!isMigrationRange(range)) {
    throw new TypeError(`Invalid migration issue range in ${filePath}.`);
  }
  return {
    id,
    code,
    range: { start: range.start, end: range.end },
    reason,
  };
}

/** Validates optional informational migration changes. */
function parseMigrationChanges(changes: unknown): readonly string[] | undefined {
  if (changes === undefined) return undefined;
  if (!Array.isArray(changes) || !changes.every((item) => isNonEmptyString(item))) {
    throw new TypeError("Invalid migration file changes.");
  }
  return changes;
}

/** Validates the dependency snapshot persisted in a migration report. */
function parseStructureIgnoreContext(
  value: unknown,
): CssDocConfigMigrationFile["structureIgnoreContext"] {
  if (value === undefined) return undefined;
  if (
    !isRecord(value) ||
    !hasOnlyMigrationRecordKeys(value, ["inherited", "dependencies"]) ||
    !isStructureIgnoreList(value.inherited) ||
    !Array.isArray(value.dependencies)
  ) {
    throw new TypeError("Invalid structure-ignore migration context.");
  }
  const dependencies = value.dependencies.map((entry: unknown) => {
    if (
      !isRecord(entry) ||
      !hasOnlyMigrationRecordKeys(entry, ["id", "sha256"]) ||
      typeof entry.id !== "string" ||
      !SHA256.test(entry.id) ||
      typeof entry.sha256 !== "string" ||
      !SHA256.test(entry.sha256)
    ) {
      throw new TypeError("Invalid structure-ignore migration dependency.");
    }
    return { id: entry.id, sha256: entry.sha256 };
  });
  if (new Set(dependencies.map(({ id }) => id)).size !== dependencies.length) {
    throw new TypeError("Duplicate structure-ignore migration dependency.");
  }
  return { inherited: value.inherited, dependencies };
}

/** Validates the original additive operation saved for later dependent migrations. */
function parseLegacyStructureIgnore(
  value: unknown,
): CssDocConfigMigrationFile["legacyStructureIgnore"] {
  if (value === undefined) return undefined;
  if (!isRecord(value)) throw new TypeError("Invalid legacy structure-ignore operation.");
  if (
    value.kind === "add" &&
    hasOnlyMigrationRecordKeys(value, ["kind", "patterns"]) &&
    isStructureIgnoreList(value.patterns)
  ) {
    return { kind: "add", patterns: value.patterns };
  }
  if (
    (value.kind === "none" || value.kind === "reset") &&
    hasOnlyMigrationRecordKeys(value, ["kind"])
  ) {
    return { kind: value.kind };
  }
  throw new TypeError("Invalid legacy structure-ignore operation.");
}

/** Validates a persisted per-file outcome and its status/hash invariants. */
function parseMigrationMetadata(
  changes: unknown,
  context: unknown,
  legacy: unknown,
): Pick<CssDocConfigMigrationFile, "changes" | "structureIgnoreContext" | "legacyStructureIgnore"> {
  const parsedChanges = parseMigrationChanges(changes);
  const parsedContext = parseStructureIgnoreContext(context);
  const parsedLegacy = parseLegacyStructureIgnore(legacy);
  return {
    ...(parsedChanges === undefined ? {} : { changes: parsedChanges }),
    ...(parsedContext === undefined ? {} : { structureIgnoreContext: parsedContext }),
    ...(parsedLegacy === undefined ? {} : { legacyStructureIgnore: parsedLegacy }),
  };
}

/** Validates a persisted per-file outcome and its status/hash invariants. */
function parseMigrationFile(value: unknown): CssDocConfigMigrationFile {
  if (
    !isRecord(value) ||
    !hasOnlyMigrationRecordKeys(value, [
      "path",
      "status",
      "beforeSha256",
      "afterSha256",
      "issues",
      "changes",
      "structureIgnoreContext",
      "legacyStructureIgnore",
    ])
  ) {
    throw new TypeError("Invalid migration file entry.");
  }
  const {
    path,
    status,
    beforeSha256,
    afterSha256,
    issues,
    changes,
    structureIgnoreContext,
    legacyStructureIgnore,
  } = value;
  if (
    !isMigrationProjectRelativePath(path) ||
    !isMigrationFileStatus(status) ||
    typeof beforeSha256 !== "string" ||
    !SHA256.test(beforeSha256) ||
    typeof afterSha256 !== "string" ||
    !SHA256.test(afterSha256) ||
    !Array.isArray(issues)
  ) {
    throw new TypeError("Invalid migration file fields.");
  }

  const parsedIssues = issues.map((issue) => parseMigrationIssue(issue, path));
  const metadata = parseMigrationMetadata(changes, structureIgnoreContext, legacyStructureIgnore);
  if (!hasConsistentFileStatus(status, beforeSha256, afterSha256, parsedIssues.length)) {
    throw new TypeError(`Inconsistent migration status for ${path}.`);
  }

  return {
    path,
    status,
    beforeSha256,
    afterSha256,
    issues: parsedIssues,
    ...metadata,
  };
}

/** Builds a one-file report result without rewriting its recorded migration state. */
function migrationResult(
  content: string,
  sourceVersion: CssDocConfigSourceVersion,
  file: CssDocConfigMigrationFile,
): CssDocConfigMigrationResult {
  return {
    content,
    report: {
      reportVersion: 1,
      sourceVersion,
      targetVersion: "1.0",
      files: [file],
    },
  };
}

/** Builds the common one-file report after a pure migration transform. */
function migrationOutcome(
  source: string,
  content: string,
  path: string,
  sourceVersion: CssDocConfigSourceVersion,
  beforeSha256: string,
  issues: CssDocConfigMigrationIssue[],
  changes?: readonly string[],
): CssDocConfigMigrationResult {
  const file: CssDocConfigMigrationFile = {
    path,
    status: issues.length > 0 ? "needs-review" : content === source ? "unchanged" : "migrated",
    beforeSha256,
    afterSha256: sha256(content),
    issues,
    ...(changes?.length ? { changes } : {}),
  };
  return migrationResult(content, sourceVersion, file);
}

/** Validates the version and shape of a persisted migration report root. */
function validateMigrationReportRoot(value: unknown): asserts value is Record<string, unknown> & {
  files: unknown[];
  sourceVersion: CssDocConfigSourceVersion;
} {
  if (
    !isRecord(value) ||
    !hasOnlyMigrationRecordKeys(value, ["reportVersion", "sourceVersion", "targetVersion", "files"])
  ) {
    throw new TypeError("Invalid migration report root.");
  }
  if (value.reportVersion !== 1) throw new TypeError("Unsupported migration report version.");
  if (!isCssDocConfigSourceVersion(value.sourceVersion) || value.targetVersion !== "1.0") {
    throw new TypeError("Invalid migration report source or target version.");
  }
  if (!Array.isArray(value.files)) throw new TypeError("Invalid migration report files.");
}

/** Rejects duplicated file paths and issue IDs in a persisted report. */
function assertUniqueReportEntries(files: readonly CssDocConfigMigrationFile[]): void {
  const filePaths = new Set<string>();
  const issueIds = new Set<string>();
  for (const file of files) {
    if (filePaths.has(file.path)) {
      throw new TypeError(`Duplicate migration file path: ${file.path}.`);
    }
    filePaths.add(file.path);
    for (const issue of file.issues) {
      if (issueIds.has(issue.id)) throw new TypeError(`Duplicate migration issue ID: ${issue.id}.`);
      issueIds.add(issue.id);
    }
  }
}

/**
 * Parses and validates a saved version 1 migration report.
 *
 * @param source - JSON-serialized report contents.
 * @returns A validated report with no untrusted fields retained.
 * @throws SyntaxError If the report isn't valid JSON.
 * @throws TypeError If the report shape or its status/hash invariants are invalid.
 */
export function parseCssDocConfigMigrationReport(source: string): CssDocConfigMigrationReport {
  const value: unknown = JSON.parse(source);
  validateMigrationReportRoot(value);
  const files = value.files.map(parseMigrationFile);
  assertUniqueReportEntries(files);
  return {
    reportVersion: 1,
    sourceVersion: value.sourceVersion,
    targetVersion: "1.0",
    files,
  };
}

/**
 * Records an author's resolution without discarding other unresolved migration issues.
 *
 * @param report - Previously validated or generated migration report.
 * @param resolution - Reviewed file contents, resolved IDs, and updated issue ranges.
 * @returns A new report with the file fingerprints updated to the reviewed contents.
 * @throws TypeError If the file, issue IDs, or supplied ranges don't match the report.
 */
export function recordCssDocConfigMigrationResolution(
  report: CssDocConfigMigrationReport,
  resolution: CssDocConfigMigrationResolution,
): CssDocConfigMigrationReport {
  const serialized = JSON.stringify(report);
  if (serialized === undefined) throw new TypeError("Invalid migration report.");
  const validatedReport = parseCssDocConfigMigrationReport(serialized);
  if (!isMigrationProjectRelativePath(resolution.path)) {
    throw new TypeError("Invalid project-relative path.");
  }
  const file = validatedReport.files.find(({ path }) => path === resolution.path);
  if (file === undefined) throw new TypeError(`Migration report has no file ${resolution.path}.`);

  const resolvedIds = new Set(resolution.resolvedIssueIds);
  if (resolvedIds.size !== resolution.resolvedIssueIds.length) {
    throw new TypeError("Resolved migration issue IDs must be unique.");
  }
  const issueIds = new Set(file.issues.map(({ id }) => id));
  if ([...resolvedIds].some((id) => !issueIds.has(id))) {
    throw new TypeError("Cannot resolve an issue that isn't present in the file report.");
  }

  const remainingIssues = file.issues.filter((issue) => !resolvedIds.has(issue.id));
  const rangeIds = Object.keys(resolution.issueRanges);
  if (
    rangeIds.length !== remainingIssues.length ||
    rangeIds.some((id) => !remainingIssues.some((issue) => issue.id === id))
  ) {
    throw new TypeError("Provide an updated range or null for every unresolved issue.");
  }
  const issues = remainingIssues.map((issue) => {
    const range = resolution.issueRanges[issue.id];
    if (range === undefined) {
      throw new TypeError(`Missing updated range for unresolved issue ${issue.id}.`);
    }
    if (range === null) {
      const { range: _previousRange, ...withoutRange } = issue;
      return withoutRange;
    }
    if (!isMigrationRange(range) || range.end > resolution.content.length) {
      throw new TypeError(`Invalid updated range for unresolved issue ${issue.id}.`);
    }
    return { ...issue, range: { start: range.start, end: range.end } };
  });
  const contentHash = sha256(resolution.content);
  const updatedFile: CssDocConfigMigrationFile = {
    ...reviewedMigrationFile(file, contentHash),
    status: issues.length === 0 ? "unchanged" : "needs-review",
    beforeSha256: contentHash,
    afterSha256: contentHash,
    issues,
  };
  return {
    ...validatedReport,
    files: validatedReport.files.map((entry) =>
      entry.path === resolution.path ? updatedFile : entry,
    ),
  };
}

/** Drops stale inherited-policy provenance when an author changes the migrated content. */
function reviewedMigrationFile(file: CssDocConfigMigrationFile, contentHash: string) {
  if (contentHash === file.afterSha256) return file;
  const { legacyStructureIgnore: _legacy, structureIgnoreContext: _context, ...reviewed } = file;
  return reviewed;
}

/** Tests a JSON value as a legacy list of structure patterns. */
export function isStructureIgnoreList(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item: unknown) => typeof item === "string");
}

/** Checks whether a legacy list can be moved without losing configuration. */
function canMigrateStructureIgnore(
  config: Record<string, unknown>,
  options: CssDocConfigMigrationOptions,
): boolean {
  const legacy = config.structureIgnore;
  if (legacy !== null && !isStructureIgnoreList(legacy)) return false;
  return (
    isStructureTargetAvailable(config.ruleOptions) && inheritedContextAvailable(config, options)
  );
}

/** Checks that a target rule-options object doesn't already specify the setting. */
function isStructureTargetAvailable(value: unknown): boolean {
  if (value === undefined) return true;
  return isRecord(value) && !Object.hasOwn(value, "structureIgnore");
}

/** Checks that an additive local list has a known inherited prefix. */
function inheritedContextAvailable(
  config: Record<string, unknown>,
  options: CssDocConfigMigrationOptions,
): boolean {
  return (
    config.structureIgnore === null ||
    !Array.isArray(config.extends) ||
    config.extends.length === 0 ||
    options.inheritedStructureIgnore !== undefined
  );
}

/** Moves a legacy additive list without discarding inherited or conflicting settings. */
function migrateStructureIgnore(
  source: string,
  config: Record<string, unknown>,
  options: CssDocConfigMigrationOptions,
  changes: string[],
): string {
  if (!Object.hasOwn(config, "structureIgnore")) {
    return preserveInheritedStructureIgnore(source, config, options, changes);
  }
  const legacy = config.structureIgnore;
  if (legacy !== null && !isStructureIgnoreList(legacy)) {
    throw new Error("Validated structureIgnore must contain only strings.");
  }
  const next =
    legacy === null ? null : [...new Set([...(options.inheritedStructureIgnore ?? []), ...legacy])];
  const content = removeValue(setValue(source, ["ruleOptions", "structureIgnore"], next), [
    "structureIgnore",
  ]);
  changes.push(
    "Moved structureIgnore to ruleOptions.structureIgnore and preserved inherited patterns.",
  );
  return content;
}

/** Preserves an inherited union when parent lists now use replacement semantics. */
function preserveInheritedStructureIgnore(
  source: string,
  config: Record<string, unknown>,
  options: CssDocConfigMigrationOptions,
  changes: string[],
): string {
  if (!Array.isArray(config.extends) || config.extends.length === 0) return source;
  if (!isStructureTargetAvailable(config.ruleOptions)) return source;
  const inherited = options.inheritedStructureIgnore;
  if (!inherited?.length) return source;
  changes.push("Preserved inherited structureIgnore patterns under ruleOptions.structureIgnore.");
  return setValue(source, ["ruleOptions", "structureIgnore"], inherited);
}

/** Adds the required version and performs deterministic legacy setting conversions. */
function migrateUnversionedConfig(
  source: string,
  path: string,
  issues: CssDocConfigMigrationIssue[],
  options: CssDocConfigMigrationOptions,
  changes: string[],
): string {
  const eol = source.includes("\r\n") ? "\r\n" : "\n";
  let content = applyEdits(
    source,
    modify(source, ["configVersion"], 1, {
      formattingOptions: { insertSpaces: true, tabSize: 2, eol },
      getInsertionIndex: () => 0,
    }),
  );
  const errors: ParseError[] = [];
  const value: unknown = parse(content, errors, { allowTrailingComma: true });
  if (errors.length === 0 && isRecord(value)) {
    if (isCssdocSchemaUrl(value.$schema)) {
      content = setValue(
        content,
        ["$schema"],
        `https://cssdoc.dev/schemas/${packageMetadata.version}/cssdoc.schema.json`,
      );
    }
    const { render } = value;
    if (isRecord(render)) content = migrateExampleFilters(content, render);
    content = migrateRuleSettings(content, value, path, issues);
    content = migrateStructureIgnore(content, value, options, changes);
  }
  content = migrateSectionOrder(content, path, issues);
  validateMigratedConfig(content, path, issues);
  return content;
}

/** Identifies cssdoc's own schema aliases without replacing a user's custom schema. */
function isCssdocSchemaUrl(value: unknown): boolean {
  return (
    typeof value === "string" &&
    (value === "https://cssdoc.dev/cssdoc.schema.json" ||
      (value.startsWith("https://cssdoc.dev/schemas/") && value.endsWith("/cssdoc.schema.json")))
  );
}

/** Renames exact legacy rules in one general or file-scoped rule map. */
function migrateExactRuleMap(
  source: string,
  rules: Record<string, unknown>,
  jsonPath: JSONPath,
  path: string,
  issues: CssDocConfigMigrationIssue[],
): string {
  let content = source;
  for (const [legacyRule, currentRule] of Object.entries(LEGACY_RULE_ALIASES)) {
    content = migrateExactRule(content, rules, jsonPath, path, issues, legacyRule, currentRule);
  }
  return content;
}

/** Migrates one exact rename, retaining conflicting declarations for review. */
function migrateExactRule(
  source: string,
  rules: Record<string, unknown>,
  jsonPath: JSONPath,
  path: string,
  issues: CssDocConfigMigrationIssue[],
  legacyRule: string,
  currentRule: string,
): string {
  if (!Object.hasOwn(rules, legacyRule)) return source;
  const legacySeverity = rules[legacyRule];
  if (Object.hasOwn(rules, currentRule)) {
    if (rules[currentRule] !== legacySeverity) {
      issues.push(
        migrationIssue(
          path,
          "conflicting-declarations",
          `Both "${legacyRule}" and "${currentRule}" are configured with different severities; resolve the conflict manually.`,
          sourceRange(source, [...jsonPath, legacyRule]),
        ),
      );
      return source;
    }
    return removeValue(source, [...jsonPath, legacyRule]);
  }
  const withCurrentRule = setValue(source, [...jsonPath, currentRule], legacySeverity);
  return removeValue(withCurrentRule, [...jsonPath, legacyRule]);
}

/** Legacy authoring IDs accepted by the config migration mappings. */
const LEGACY_CONFIG_RULE_NAME_SET: ReadonlySet<string> = new Set([
  ...Object.keys(LEGACY_RULE_ALIASES),
  ...Object.keys(LEGACY_SCOPED_RULE_ALIASES),
]);

/** Moves one legacy rule setting into its equivalent generic, tag-scoped setting. */
function migrateScopedRuleMap(
  source: string,
  settings: Record<string, unknown>,
  settingsPath: JSONPath,
  path: string,
  issues: CssDocConfigMigrationIssue[],
): string {
  const { rules } = settings;
  if (!isRecord(rules)) return source;
  let content = source;
  for (const [legacyRule, target] of Object.entries(LEGACY_SCOPED_RULE_ALIASES)) {
    content = migrateScopedRule(
      content,
      rules,
      settings,
      legacyRule,
      target,
      settingsPath,
      path,
      issues,
    );
  }
  if (Object.keys(rules).length > 0) {
    const tree = parseTree(content, undefined, { allowTrailingComma: true });
    const remaining = tree && findNodeAtLocation(tree, [...settingsPath, "rules"]);
    if (remaining?.type === "object" && remaining.children?.length === 0) {
      content = removeValue(content, [...settingsPath, "rules"]);
    }
  }
  return content;
}

/** Migrates one legacy rule, preserving conflicts with explicit tag-scoped settings. */
function migrateScopedRule(
  source: string,
  rules: Record<string, unknown>,
  settings: Record<string, unknown>,
  legacyRule: string,
  target: (typeof LEGACY_SCOPED_RULE_ALIASES)[string],
  settingsPath: JSONPath,
  path: string,
  issues: CssDocConfigMigrationIssue[],
): string {
  if (!Object.hasOwn(rules, legacyRule)) return source;
  const legacySeverity = rules[legacyRule];
  const tagRules = isRecord(settings.ruleSeveritiesByTag) ? settings.ruleSeveritiesByTag : {};
  const conflicts = conflictingScopedTags(tagRules, target, legacySeverity);
  if (conflicts.length > 0) {
    issues.push(
      migrationIssue(
        path,
        "conflicting-declarations",
        `Both "${legacyRule}" and the scoped "${target.rule}" rule for ${conflicts.map((tag) => `"${tag}"`).join(", ")} are configured with different severities; resolve the conflict manually.`,
        sourceRange(source, [...settingsPath, "rules", legacyRule]),
      ),
    );
    return source;
  }
  let content = source;
  for (const tag of target.tags) {
    const scopedRules = tagRules[tag];
    if (isRecord(scopedRules) && Object.hasOwn(scopedRules, target.rule)) continue;
    content = setValue(
      content,
      [...settingsPath, "ruleSeveritiesByTag", tag, target.rule],
      legacySeverity,
    );
  }
  return removeValue(content, [...settingsPath, "rules", legacyRule]);
}

/** Returns tag scopes that already define a different severity for the target rule. */
function conflictingScopedTags(
  tagRules: Record<string, unknown>,
  target: (typeof LEGACY_SCOPED_RULE_ALIASES)[string],
  severity: unknown,
): string[] {
  return target.tags.filter((tag) => {
    const scopedRules = tagRules[tag];
    return (
      isRecord(scopedRules) &&
      Object.hasOwn(scopedRules, target.rule) &&
      scopedRules[target.rule] !== severity
    );
  });
}

/** Migrates rule renames and scoped mappings in global and matching-file settings. */
function migrateRuleSettings(
  source: string,
  config: Record<string, unknown>,
  path: string,
  issues: CssDocConfigMigrationIssue[],
): string {
  let content = source;
  for (const { value, path: settingsPath } of configSettingLayers(config)) {
    if (isRecord(value.rules)) {
      content = migrateExactRuleMap(content, value.rules, [...settingsPath, "rules"], path, issues);
    }
    content = migrateScopedRuleMap(content, value, settingsPath, path, issues);
    reportAmbiguousAliasRule(content, value, settingsPath, path, issues);
    reportRemovedSummaryConflictRule(content, value, settingsPath, path, issues);
  }
  const updated: unknown = parse(content, undefined, { allowTrailingComma: true });
  if (!isRecord(updated)) throw new Error(`Cannot read migrated settings in ${path}.`);
  content = migrateLegacyTagSeverityKeys(content, updated, path, issues);
  reportRemovedTagSettings(content, updated, path, issues);
  return content;
}

/** Reports removed summary-conflict settings without discarding them. */
function reportRemovedSummaryConflictRule(
  source: string,
  settings: Record<string, unknown>,
  settingsPath: JSONPath,
  path: string,
  issues: CssDocConfigMigrationIssue[],
): void {
  const maps: JSONPath[] = [[...settingsPath, "rules"]];
  if (isRecord(settings.ruleSeveritiesByTag)) {
    for (const tag of Object.keys(settings.ruleSeveritiesByTag)) {
      maps.push([...settingsPath, "ruleSeveritiesByTag", tag]);
    }
  }
  for (const mapPath of maps) {
    const keyPath = [...mapPath, "record-summary-conflict"];
    const range = sourceKeyRange(source, keyPath);
    if (!range) continue;
    issues.push(
      migrationIssue(
        path,
        "ambiguous-rule-mapping",
        '"record-summary-conflict" was removed with @summary; review this rule setting.',
        range,
      ),
    );
  }
}

/** Reports removed tag configuration that can't map to remark kinds safely. */
function reportRemovedTagSettings(
  source: string,
  config: Record<string, unknown>,
  path: string,
  issues: CssDocConfigMigrationIssue[],
): void {
  const prose = isRecord(config.prose) ? config.prose : {};
  for (const [object, objectPath] of [
    [config.supportForTags, ["supportForTags"]],
    [prose.tags, ["prose", "tags"]],
  ] as const) {
    if (!isRecord(object)) continue;
    reportRemovedTagObject(source, object, objectPath, path, issues);
  }
}

/** Reports removed tags in one config settings map. */
function reportRemovedTagObject(
  source: string,
  object: Record<string, unknown>,
  objectPath: readonly string[],
  path: string,
  issues: CssDocConfigMigrationIssue[],
): void {
  for (const key of Object.keys(object)) {
    const bare = key.startsWith("@") ? key.slice(1) : key;
    if (!LEGACY_REMOVED_TAG_SETTINGS.has(bare.toLowerCase())) continue;
    const range = sourceKeyRange(source, [...objectPath, key]);
    if (!range) throw new Error(`Cannot map tag setting ${JSON.stringify(key)} in ${path}.`);
    issues.push(
      migrationIssue(
        path,
        "ambiguous-rule-mapping",
        `"${key}" configures a removed tag; review its settings against the 1.0 grammar.`,
        range,
      ),
    );
  }
}

/** Reports a removed tag's settings without deleting or guessing their replacement. */
function reportRemovedTagSetting(
  source: string,
  key: string,
  settingPath: JSONPath,
  path: string,
  issues: CssDocConfigMigrationIssue[],
): void {
  const range = sourceKeyRange(source, [...settingPath, "ruleSeveritiesByTag", key]);
  if (!range) throw new Error(`Cannot map tag-scoped setting ${JSON.stringify(key)} in ${path}.`);
  issues.push(
    migrationIssue(
      path,
      "ambiguous-rule-mapping",
      `"${key}" configures a removed tag; review its rules against the 1.0 grammar.`,
      range,
    ),
  );
}

/** Detects another tag setting that resolves to the same canonical spelling. */
function hasTagSettingConflict(keys: string[], key: string, canonical: string): boolean {
  return keys.some((other) => {
    const otherBare = other.startsWith("@") ? other.slice(1) : other;
    const otherName = otherBare.toLowerCase();
    const otherCanonical = Object.hasOwn(LEGACY_TAG_RENAMES, otherName)
      ? LEGACY_TAG_RENAMES[otherName]
      : otherBare;
    return other !== key && otherCanonical.toLowerCase() === canonical.toLowerCase();
  });
}

/** Finds the root and override layers that may contain settings. */
function configSettingLayers(config: Record<string, unknown>) {
  const settings: Array<{ value: Record<string, unknown>; path: JSONPath }> = [
    { value: config, path: [] },
  ];
  if (Array.isArray(config.overrides)) {
    for (const [index, override] of config.overrides.entries()) {
      if (isRecord(override)) settings.push({ value: override, path: ["overrides", index] });
    }
  }
  return settings;
}

/** Renames legacy tag-scoped settings without moving their comments or values. */
function migrateLegacyTagSeverityKeys(
  source: string,
  config: Record<string, unknown>,
  path: string,
  issues: CssDocConfigMigrationIssue[],
): string {
  let content = source;
  for (const setting of configSettingLayers(config)) {
    if (!isRecord(setting.value.ruleSeveritiesByTag)) continue;
    const keys = Object.keys(setting.value.ruleSeveritiesByTag);
    for (const key of keys) {
      content = migrateLegacyTagSeverityKey(content, key, keys, setting.path, path, issues);
    }
  }
  return content;
}

/** Renames one tag severity key unless it is removed or conflicts with another key. */
function migrateLegacyTagSeverityKey(
  content: string,
  key: string,
  keys: string[],
  settingPath: JSONPath,
  path: string,
  issues: CssDocConfigMigrationIssue[],
): string {
  const bare = key.startsWith("@") ? key.slice(1) : key;
  if (LEGACY_REMOVED_TAG_SETTINGS.has(bare.toLowerCase())) {
    reportRemovedTagSetting(content, key, settingPath, path, issues);
    return content;
  }
  if (!Object.hasOwn(LEGACY_TAG_RENAMES, bare.toLowerCase())) return content;
  const canonical = LEGACY_TAG_RENAMES[bare.toLowerCase()];
  const range = sourceKeyRange(content, [...settingPath, "ruleSeveritiesByTag", key]);
  if (!range) throw new Error(`Cannot map tag-scoped setting ${JSON.stringify(key)} in ${path}.`);
  if (hasTagSettingConflict(keys, key, canonical)) {
    issues.push(
      migrationIssue(
        path,
        "conflicting-declarations",
        `Both "${key}" and "${canonical}" configure the same tag; resolve the conflict manually.`,
        range,
      ),
    );
    return content;
  }
  const replacement = key.startsWith("@") ? `@${canonical}` : canonical;
  return `${content.slice(0, range.start)}${JSON.stringify(replacement)}${content.slice(range.end)}`;
}

/** Keeps the legacy alias rule but flags its context-dependent 1.0 scope for review. */
function reportAmbiguousAliasRule(
  source: string,
  settings: Record<string, unknown>,
  settingsPath: JSONPath,
  path: string,
  issues: CssDocConfigMigrationIssue[],
): void {
  const { rules } = settings;
  if (!isRecord(rules) || !Object.hasOwn(rules, "alias-requires-canonical")) return;
  issues.push(
    migrationIssue(
      path,
      "ambiguous-rule-mapping",
      `"alias-requires-canonical" needs review: config-only migration cannot determine whether its severity should apply to the 1.0 missing-argument check without also affecting other alias diagnostics.`,
      sourceRange(source, [...settingsPath, "rules", "alias-requires-canonical"]),
    ),
  );
}

/** Replaces legacy filter resets with the explicit unfiltered mode. */
function migrateExampleFilters(source: string, render: Record<string, unknown>): string {
  const { exampleFilters } = render;
  if (!isRecord(exampleFilters)) return source;
  let content = source;
  for (const [surface, filter] of Object.entries(exampleFilters)) {
    if (filter === null) content = setValue(content, ["render", "exampleFilters", surface], "all");
  }
  return content;
}

/** Adds a parse or root-shape issue without changing the source. */
function reportInvalidConfig(
  path: string,
  errors: readonly ParseError[],
  issues: CssDocConfigMigrationIssue[],
): void {
  const parseIssue = errors[0];
  const reason =
    parseIssue === undefined
      ? "The config root must be a JSON object."
      : `Invalid JSONC: ${printParseErrorCode(parseIssue.error)}.`;
  const range =
    parseIssue === undefined
      ? undefined
      : { start: parseIssue.offset, end: parseIssue.offset + parseIssue.length };
  issues.push(migrationIssue(path, "unsupported-config-setting", reason, range));
}

/** Reports an unsupported explicit config version without rewriting the file. */
function reportUnsupportedVersion(
  source: string,
  path: string,
  version: unknown,
  issues: CssDocConfigMigrationIssue[],
): void {
  const renderedVersion = JSON.stringify(version) ?? "undefined";
  issues.push(
    migrationIssue(
      path,
      "unsupported-config-setting",
      `Cannot migrate configVersion ${renderedVersion} as a 0.20.x config.`,
      sourceRange(source, ["configVersion"]),
    ),
  );
}

/** Converts a 0.20.x config to the versioned configVersion 1 JSONC shape. */
export function migrateConfigText(
  source: string,
  options: CssDocConfigMigrationOptions,
): CssDocConfigMigrationResult {
  assertCssDocConfigSourceVersion(options.sourceVersion);
  const beforeSha256 = sha256(source);
  const previous = priorConfigMigrationResult(source, options, beforeSha256);
  if (previous !== undefined) return previous;

  const issues: CssDocConfigMigrationIssue[] = [];
  const changes: string[] = [];
  const content = migrateConfigSource(source, options, issues, changes);
  return migrationOutcome(
    source,
    content,
    options.path,
    options.sourceVersion,
    beforeSha256,
    issues,
    changes,
  );
}

/** Reuses a prior outcome or reports a file whose content diverged from that outcome. */
function priorConfigMigrationResult(
  source: string,
  options: CssDocConfigMigrationOptions,
  beforeSha256: string,
): CssDocConfigMigrationResult | undefined {
  const { previousFile } = options;
  if (previousFile === undefined) return undefined;
  const previous = parseMigrationFile(previousFile);
  if (previous.path !== options.path) {
    throw new TypeError(`Previous migration report path doesn't match ${options.path}.`);
  }
  if (previous.afterSha256 === beforeSha256) {
    return migrationResult(source, options.sourceVersion, previous);
  }
  if (previous.beforeSha256 === beforeSha256) return undefined;
  const issue = migrationIssue(
    options.path,
    "file-changed",
    "The file matches neither the recorded before nor after hash; review it before migrating again.",
  );
  return migrationResult(source, options.sourceVersion, {
    path: options.path,
    status: "needs-review",
    beforeSha256,
    afterSha256: beforeSha256,
    issues: [...previous.issues, issue],
  });
}

/** Parses one config and applies the supported legacy conversions. */
function migrateConfigSource(
  source: string,
  options: CssDocConfigMigrationOptions,
  issues: CssDocConfigMigrationIssue[],
  changes: string[],
): string {
  const { path } = options;
  const errors: ParseError[] = [];
  const config: unknown = parse(source, errors, { allowTrailingComma: true });
  if (errors.length > 0 || !isRecord(config)) {
    reportInvalidConfig(path, errors, issues);
    return source;
  }
  if (reportUnsafeStructureMigration(source, config, options, issues)) return source;
  if (config.configVersion === undefined) {
    return migrateUnversionedConfig(source, path, issues, options, changes);
  }
  if (config.configVersion === 1) {
    const content = migrateStructureIgnore(source, config, options, changes);
    validateMigratedConfig(content, path, issues);
    return content;
  }
  reportUnsupportedVersion(source, path, config.configVersion, issues);
  return source;
}

/** Reports unsafe structure migrations before writing any file changes. */
function reportUnsafeStructureMigration(
  source: string,
  config: Record<string, unknown>,
  options: CssDocConfigMigrationOptions,
  issues: CssDocConfigMigrationIssue[],
): boolean {
  if (config.configVersion !== undefined && config.configVersion !== 1) return false;
  if (!unsafeStructureIgnoreMigration(config, options)) return false;
  issues.push(
    migrationIssue(
      options.path,
      "unsupported-config-setting",
      `Cannot preserve structureIgnore during config migration.${options.structureIgnoreContextError ? ` ${options.structureIgnoreContextError}` : ""}`,
      sourceRange(source, ["structureIgnore"]) ?? sourceRange(source, ["extends"]),
    ),
  );
  return true;
}

/** Rejects conversions whose inherited list or existing target cannot be preserved safely. */
function unsafeStructureIgnoreMigration(
  config: Record<string, unknown>,
  options: CssDocConfigMigrationOptions,
): boolean {
  if (Object.hasOwn(config, "structureIgnore")) return !canMigrateStructureIgnore(config, options);
  if (!Array.isArray(config.extends) || config.extends.length === 0) return false;
  const { ruleOptions } = config;
  if (isRecord(ruleOptions) && Object.hasOwn(ruleOptions, "structureIgnore")) return false;
  if (options.inheritedStructureIgnore === undefined) return true;
  return ruleOptions === null && options.inheritedStructureIgnore.length > 0;
}

/** Unresolved issue from a source migration. */
interface SourceMigrationIssue {
  code: CssDocConfigMigrationIssueCode;
  reason: string;
  start: number;
  end: number;
}

/** Safe source replacement for a directive or legacy doc tag. */
interface SourceMigrationEdit {
  start: number;
  end: number;
  text: string;
}

/** Source syntax inspection, including whether the source was parseable as CSS. */
interface SourceSyntaxInspection {
  edits: SourceMigrationEdit[];
  issues: SourceMigrationIssue[];
  parseable: boolean;
}

/** Collects independent edits and issues produced by inspecting authored tags. */
function collectAuthoredTagMigrations(
  source: string,
  index: ReturnType<typeof createIndex>,
  inspect: (
    source: string,
    tag: AuthoredDocTag,
    record: ReturnType<typeof createIndex>["records"][number],
  ) => {
    edits: SourceMigrationEdit[];
    issues: SourceMigrationIssue[];
  },
): { edits: SourceMigrationEdit[]; issues: SourceMigrationIssue[] } {
  const edits: SourceMigrationEdit[] = [];
  const issues: SourceMigrationIssue[] = [];
  for (const record of index.records) {
    for (const tag of record.authoredDocTags ?? []) {
      const result = inspect(source, tag, record);
      edits.push(...result.edits);
      issues.push(...result.issues);
    }
  }
  return { edits, issues };
}

/** Reuses a prior outcome when the source matches a recorded migration fingerprint. */
function priorDirectiveMigrationResult(
  source: string,
  options: CssDocDirectiveMigrationOptions,
): CssDocConfigMigrationResult | undefined {
  const { path, sourceVersion, previousFile } = options;
  if (previousFile === undefined) return undefined;
  const beforeSha256 = sha256(source);
  const previous = parseMigrationFile(previousFile);
  if (previous.path !== path) {
    throw new TypeError(`Previous migration report path doesn't match ${path}.`);
  }
  if (previous.afterSha256 === beforeSha256) {
    return migrationResult(source, sourceVersion, previous);
  }
  if (previous.beforeSha256 !== beforeSha256) {
    const issue = migrationIssue(
      path,
      "file-changed",
      "The file matches neither the recorded before nor after hash; review it before migrating again.",
    );
    return migrationResult(source, sourceVersion, {
      path,
      status: "needs-review",
      beforeSha256,
      afterSha256: beforeSha256,
      issues: [...previous.issues, issue],
    });
  }
  return undefined;
}

/** Collects safe renames and source-mapped review issues from directive rule names. */
function inspectDirectiveRules(source: string): {
  edits: SourceMigrationEdit[];
  issues: SourceMigrationIssue[];
} {
  const edits: SourceMigrationEdit[] = [];
  const issues: SourceMigrationIssue[] = [];
  for (const token of highlightDirectives(source)) {
    if (token.role !== "directiveRule") continue;
    const rule = source.slice(token.start, token.end);
    const replacement = directiveRuleReplacement(rule);
    if (replacement !== undefined) {
      edits.push({ ...token, text: replacement });
      continue;
    }
    const open = rule.indexOf("(");
    if (!AUTHOR_RULE_NAME_SET.has(open === -1 ? rule : rule.slice(0, open))) {
      issues.push({
        code: "unsupported-legacy-syntax",
        reason: `Directive rule "${rule}" isn't a registered authoring rule; review it instead of changing its suppression scope.`,
        start: token.start,
        end: token.end,
      });
    }
  }
  issues.push(...inspectRemovedDirectiveTags(source));
  return { edits, issues };
}

/** Reports directive tag scopes that no longer exist in the 1.0 grammar. */
function inspectRemovedDirectiveTags(source: string): SourceMigrationIssue[] {
  const issues: SourceMigrationIssue[] = [];
  for (const token of highlightDirectives(source, true)) {
    if (token.role !== "directiveTag") continue;
    const tag = source.slice(token.start, token.end);
    const bare = tag.startsWith("@") ? tag.slice(1) : tag;
    if (!LEGACY_REMOVED_TAG_SETTINGS.has(bare.toLowerCase())) continue;
    issues.push({
      code: "unsupported-legacy-syntax",
      reason: `Directive tag "${tag}" was removed; review the suppression scope.`,
      start: token.start,
      end: token.end,
    });
  }
  return issues;
}

/** Maps an exact legacy directive name to its equivalent 1.0 selector. */
function directiveRuleReplacement(rule: string): string | undefined {
  const replacement = DIRECTIVE_RULE_RENAMES.get(rule);
  if (replacement !== undefined) return replacement;
  const scoped = Object.hasOwn(LEGACY_SCOPED_RULE_ALIASES, rule)
    ? LEGACY_SCOPED_RULE_ALIASES[rule]
    : undefined;
  return scoped ? `${scoped.rule}(${scoped.tags.join(", ")})` : undefined;
}

/** Applies non-overlapping source edits and moves unresolved ranges with earlier edits. */
function applySourceMigration(
  source: string,
  edits: readonly SourceMigrationEdit[],
  issues: readonly SourceMigrationIssue[],
  path: string,
): { content: string; issues: CssDocConfigMigrationIssue[] } {
  const ordered = edits.toSorted((a, b) => a.start - b.start || a.end - b.end);
  for (const [index, edit] of ordered.entries()) {
    const previous = ordered[index - 1];
    if (
      edit.start < 0 ||
      edit.end < edit.start ||
      edit.end > source.length ||
      (previous !== undefined && (edit.start < previous.end || edit.start === previous.start))
    ) {
      throw new Error(`Overlapping or invalid source migration edits in ${path}`);
    }
  }
  let content = source;
  for (const edit of ordered.toReversed()) {
    content = `${content.slice(0, edit.start)}${edit.text}${content.slice(edit.end)}`;
  }
  const fileIssues = issues.map(({ code, reason, start, end }) => {
    const mappedStart = mapMigrationOffset(ordered, start, false);
    const mappedEnd = mapMigrationOffset(ordered, end, true);
    return migrationIssue(path, code, reason, { start: mappedStart, end: mappedEnd });
  });
  return { content, issues: fileIssues };
}

/** Maps an issue boundary through source edits, retaining any intersecting replacement. */
function mapMigrationOffset(
  edits: readonly SourceMigrationEdit[],
  position: number,
  end: boolean,
): number {
  const shift = edits
    .filter(
      (edit) => edit.end < position || (edit.end === position && (edit.start < position || !end)),
    )
    .reduce((offset, edit) => offset + edit.text.length - (edit.end - edit.start), 0);
  const crossing = edits.find((edit) => edit.start < position && position < edit.end);
  return crossing === undefined
    ? position + shift
    : crossing.start + shift + (end ? crossing.text.length : 0);
}

/** Converts a 1-based source position into a UTF-16 offset. */
function sourceOffset(
  source: string,
  position: { line: number; column: number },
): number | undefined {
  if (!Number.isInteger(position.line) || !Number.isInteger(position.column)) return undefined;
  if (position.line < 1 || position.column < 1) return undefined;
  let lineStart = 0;
  for (let line = 1; line < position.line; line++) {
    const lineEnding = source.indexOf("\n", lineStart);
    if (lineEnding === -1) return undefined;
    lineStart = lineEnding + 1;
  }
  const lineEnding = source.indexOf("\n", lineStart);
  const lineEnd = lineEnding === -1 ? source.length : lineEnding;
  const offset = lineStart + position.column - 1;
  return offset <= lineEnd ? offset : undefined;
}

/** Maps an index source span into offsets in the original CSS file. */
function sourceRangeForSpan(
  source: string,
  span: { start: { line: number; column: number }; end: { line: number; column: number } },
): CssDocConfigMigrationRange | undefined {
  const start = sourceOffset(source, span.start);
  const end = sourceOffset(source, span.end);
  return start === undefined || end === undefined ? undefined : { start, end };
}

/** Flattens the authored doc tags used by source migration inspections. */
function authoredDocTags(index: ReturnType<typeof createIndex>): AuthoredDocTag[] {
  return index.records.flatMap((record) => record.authoredDocTags ?? []);
}

/** Finds the UTF-16 offset at the start of a 1-based line, accepting all CSS line endings. */
function lineStartOffset(source: string, line: number): number | undefined {
  if (!Number.isInteger(line) || line < 1) return undefined;
  let start = 0;
  for (let current = 1; current < line; current++) {
    const ending = nextLineEnding(source, start);
    if (ending === -1) return undefined;
    start = ending + (source[ending] === "\r" && source[ending + 1] === "\n" ? 2 : 1);
  }
  return start;
}

/** Finds the first CR or LF offset, or -1 when the source has no further line ending. */
function nextLineEnding(source: string, start: number): number {
  const lf = source.indexOf("\n", start);
  const cr = source.indexOf("\r", start);
  return lf === -1 ? cr : cr === -1 ? lf : Math.min(lf, cr);
}

/** Finds the offset of the next CSS line ending or the end of the source. */
function lineEndOffset(source: string, start: number): number {
  const ending = nextLineEnding(source, start);
  return ending === -1 ? source.length : ending;
}

/** Returns the physical line containing an offset and the offset after its ending. */
function sourceLineBounds(
  source: string,
  offset: number,
): { start: number; end: number; after: number } {
  const lineStart =
    Math.max(source.lastIndexOf("\n", offset - 1), source.lastIndexOf("\r", offset - 1)) + 1;
  const end = lineEndOffset(source, offset);
  const after =
    source[end] === "\r" && source[end + 1] === "\n"
      ? end + 2
      : end < source.length
        ? end + 1
        : end;
  return { start: lineStart, end, after };
}

/** Maps an offset inside an authored tag's text to the original CSS source. */
function sourceOffsetFromTagText(
  source: string,
  tag: AuthoredDocTag,
  tagTextOffset: number,
): number | undefined {
  if (
    tag.span === undefined ||
    !Number.isInteger(tagTextOffset) ||
    tagTextOffset < 0 ||
    tagTextOffset > tag.text.length
  ) {
    return undefined;
  }
  const precedingText = tag.text.slice(0, tagTextOffset);
  const lineIndex = (precedingText.match(/\r\n|\r|\n/gu) ?? []).length;
  const tagLineStart =
    Math.max(precedingText.lastIndexOf("\n"), precedingText.lastIndexOf("\r")) + 1;
  const tagLineEnd = lineEndOffset(tag.text, tagLineStart);
  const tagLine = tag.text.slice(tagLineStart, tagLineEnd);
  const sourceLine = tag.span.start.line + lineIndex;
  const sourceLineStart = lineStartOffset(source, sourceLine);
  if (sourceLineStart === undefined) return undefined;
  const sourceLineEnd = lineEndOffset(source, sourceLineStart);
  const sourceLineText = source.slice(sourceLineStart, sourceLineEnd);
  const tagColumn = sourceLineText.indexOf(tagLine);
  if (tagColumn === -1) return undefined;
  const offset = sourceLineStart + tagColumn + tagTextOffset - tagLineStart;
  return offset <= sourceLineEnd ? offset : undefined;
}

/** Whether a remarks tag needs author review. */
function hasAmbiguousLegacyRemark(tag: AuthoredDocTag): boolean {
  if (tag.canonicalName !== "remarks") return false;
  const undividedProse = !tag.hasDivider && Boolean(tag.argument.trim() || tag.proseText.trim());
  const unrecognizedKind = tag.remarkKind !== undefined && tag.remarkKindKnown === false;
  return undividedProse || unrecognizedKind;
}

/** Explains why a legacy remark block needs author review. */
function ambiguousRemarkReason(tag: AuthoredDocTag): string {
  const kind = tag.remarkKind;
  if (kind !== undefined && tag.remarkKindKnown === false) {
    return `The 1.0 parser doesn't recognize remark kind "${kind}"; verify it is configured as a custom kind or rewrite the legacy prose explicitly.`;
  }
  return 'An undivided "@remarks" block is ambiguous between legacy prose and a 1.0 remark kind; review whether to use "@remarks - prose" or "@remarks <kind> - prose".';
}

/** Collects source ranges and issues for ambiguous legacy remarks. */
function inspectAmbiguousRemarks(
  source: string,
  index: ReturnType<typeof createIndex>,
): { issues: SourceMigrationIssue[]; ranges: CssDocConfigMigrationRange[] } {
  const issues: SourceMigrationIssue[] = [];
  const ranges: CssDocConfigMigrationRange[] = [];

  for (const tag of authoredDocTags(index)) {
    if (!hasAmbiguousLegacyRemark(tag) || tag.span === undefined) continue;
    const range = sourceRangeForSpan(source, tag.span);
    if (range === undefined) continue;
    ranges.push(range);
    issues.push({
      code: "ambiguous-legacy-syntax",
      reason: ambiguousRemarkReason(tag),
      ...range,
    });
  }
  return { issues, ranges };
}

/** Identifies property syntax that needs an author decision. */
function legacyPropertySyntaxReason(tag: AuthoredDocTag): string | undefined {
  const name = tag.name.toLowerCase();
  if (name === "defaultvalue") {
    return 'Review the legacy "@defaultValue": a documented default may differ from a CSS registered initial value.';
  }
  if (name !== "cssproperty" && name !== "property") return undefined;
  const argument = tag.argument.trim();
  const tail = argument.slice(firstHeaderToken(argument).length).trimStart();
  return tail.startsWith("<")
    ? "Review the positional property syntax and migrate it to explicit header metadata."
    : undefined;
}

/** Reports legacy element profile prefixes rather than treating them as element names. */
function legacyElementProfileReason(tag: AuthoredDocTag): string | undefined {
  if (tag.name.toLowerCase() !== "element") return undefined;
  const argument = tag.argument.trim();
  const colon = argument.indexOf(":");
  if (colon < 1) return undefined;
  const profile = argument.slice(0, colon).trim();
  if (firstHeaderToken(profile) !== profile || !argument.slice(colon + 1).trim()) return undefined;
  return "Review the legacy element profile prefix and move it to {@profile name} metadata.";
}

/** Reports removed demo integration and legacy property syntax needing author review. */
function inspectLegacyUnsupportedTag(source: string, tag: AuthoredDocTag): SourceMigrationIssue[] {
  const demo = tag.name.toLowerCase() === "demo";
  const reason = demo
    ? 'The legacy "@demo" tag and its automatic preview integration were removed; migrate the content to "@example" and update any consumer preview hook manually.'
    : (legacyPropertySyntaxReason(tag) ?? legacyElementProfileReason(tag));
  if (!reason || tag.span === undefined) return [];
  const range = sourceRangeForSpan(source, tag.span);
  if (range === undefined) return [];
  return [
    { code: demo ? "manual-integration-update" : "unsupported-legacy-syntax", reason, ...range },
  ];
}

/** Reports removed integration and unsupported legacy tag syntax. */
function inspectLegacyUnsupportedTags(
  source: string,
  index: ReturnType<typeof createIndex>,
): SourceMigrationIssue[] {
  return authoredDocTags(index).flatMap((tag) => inspectLegacyUnsupportedTag(source, tag));
}

/** Returns the safe 1.0 header replacement for a legacy prose tag. */
function legacyProseTagReplacement(tag: AuthoredDocTag): string | undefined {
  const name = tag.name.toLowerCase();
  if (Object.hasOwn(LEGACY_TAG_RENAMES, name)) return `@${LEGACY_TAG_RENAMES[name]}`;
  if (!tag.argument.trim() && !tag.proseText.trim()) return undefined;
  const remarkKind = LEGACY_REMARK_TAGS[name];
  if (remarkKind !== undefined) return appendLegacyDivider(`@remarks ${remarkKind}`, tag);
  if (name === "privateremarks") return appendLegacyDivider("@remarks {@private}", tag);
  return legacyDividerTagReplacement(tag);
}

/** Adds the target prose divider only when the legacy tag lacked one. */
function appendLegacyDivider(header: string, tag: AuthoredDocTag): string {
  return tag.hasDivider ? header : `${header} -`;
}

/** Converts legacy prose-only tags whose target form requires a divider. */
function legacyDividerTagReplacement(tag: AuthoredDocTag): string | undefined {
  const canonicalName = tag.canonicalName?.toLowerCase() ?? "";
  return !tag.hasDivider && LEGACY_DIVIDER_TAGS.has(canonicalName) ? `@${tag.name} -` : undefined;
}

/** Collects safe, source-preserving edits for legacy prose tags. */
function inspectSafeLegacyProseTags(
  source: string,
  index: ReturnType<typeof createIndex>,
): { edits: SourceMigrationEdit[]; ranges: CssDocConfigMigrationRange[] } {
  const edits: SourceMigrationEdit[] = [];
  const ranges: CssDocConfigMigrationRange[] = [];
  for (const tag of authoredDocTags(index)) {
    const replacement = legacyProseTagReplacement(tag);
    if (replacement === undefined || tag.span === undefined) continue;
    const range = sourceRangeForSpan(source, tag.span);
    if (range === undefined) continue;
    const nameEnd = range.start + tag.name.length + 1;
    if (source.slice(range.start, nameEnd) !== `@${tag.name}`) continue;
    edits.push({ start: range.start, end: nameEnd, text: replacement });
    ranges.push(range);
  }
  return { edits, ranges };
}

/** Removes one source-mapped tag line when the block has no continuation lines. */
function singleLineTagRemovalEdit(
  source: string,
  range: CssDocConfigMigrationRange,
): { edit?: SourceMigrationEdit; reason?: string } {
  const { start: lineStart, end: lineEnd, after } = sourceLineBounds(source, range.start);
  const prefix = source.slice(lineStart, range.start).trimEnd();
  if (
    range.end > lineEnd ||
    !prefix.endsWith("*") ||
    prefix.slice(0, -1).trim() !== "" ||
    source.slice(range.end, lineEnd).trim() !== ""
  ) {
    return { reason: "The tag isn't an isolated single-line block; review it manually." };
  }
  return { edit: { start: lineStart, end: after, text: "" } };
}

/** Identifies the legacy record-summary tag through its authored or canonical name. */
function isLegacySummaryTag(tag: AuthoredDocTag): boolean {
  return tag.canonicalName?.toLowerCase() === "summary" || tag.name.toLowerCase() === "summary";
}

/** Whether summary prose is nonempty and can be moved without line-structure changes. */
function isSingleLineSummary(summary: string | undefined): summary is string {
  return Boolean(summary?.trim()) && !summary?.includes("\n") && !summary?.includes("\r");
}

/** Returns the author-review reason when a record contains multiple legacy summaries. */
function duplicateSummaryReason(tags: readonly AuthoredDocTag[]): string | undefined {
  return tags.length === 1 ? undefined : 'Multiple "@summary" tags need manual consolidation.';
}

/** Returns the exact one-line legacy summary body when its source span is clear. */
function legacySummaryText(
  source: string,
  tag: AuthoredDocTag,
  range: CssDocConfigMigrationRange,
): string | undefined {
  const start = range.start + tag.name.length + 1;
  const summary = source.slice(start, range.end).trim();
  if (!isSingleLineSummary(summary)) return undefined;
  if (tag.hasDivider && !tag.argument.trim()) return summary.slice(1).trimStart();
  return summary;
}

/** Returns a validated insertion point after the record header's metadata. */
function summaryInsertionPoint(
  source: string,
  tag: AuthoredDocTag,
): { position?: number; reason?: string } {
  if (tag.span === undefined || tag.hasDivider) {
    return { reason: "The record already has a summary or its opener cannot be mapped." };
  }
  const range = sourceRangeForSpan(source, tag.span);
  if (range === undefined) {
    return { reason: 'The record opener for "@summary" has no source range.' };
  }
  const headerEnd = range.start + tag.headerText.length;
  if (source.slice(range.start, headerEnd) !== tag.headerText) {
    return { reason: 'The record opener for "@summary" could not be mapped to its source.' };
  }
  const subject = firstHeaderToken(tag.argument);
  const tagNameEnd = range.start + tag.name.length + 1;
  const subjectStart = source.indexOf(subject, tagNameEnd);
  const subjectEnd = subjectStart + subject.length;
  const headerTail = source.slice(subjectEnd, headerEnd).trim();
  if (
    !subject ||
    subjectStart < tagNameEnd ||
    subjectEnd > headerEnd ||
    source.slice(tagNameEnd, subjectStart).trim() !== "" ||
    (headerTail !== "" && headerTail !== "{@private}")
  ) {
    return {
      reason:
        "The record opener has additional header content; review the summary placement manually.",
    };
  }
  return { position: headerEnd };
}

/** Creates an unresolved summary result with its original source range. */
function summaryMigrationFailure(range: CssDocConfigMigrationRange, reason: string) {
  return {
    edits: [],
    issue: {
      code: "ambiguous-legacy-syntax" as const,
      reason,
      ...range,
    },
    range,
  };
}

/** Builds safe header and deletion edits for a source-mapped summary. */
function migrateLegacySummary(
  source: string,
  record: ReturnType<typeof createIndex>["records"][number],
  tag: AuthoredDocTag,
  range: CssDocConfigMigrationRange,
) {
  const summary = legacySummaryText(source, tag, range);
  if (!isSingleLineSummary(summary)) {
    return summaryMigrationFailure(
      range,
      'The "@summary" prose is empty or spans multiple lines; move it into the record header manually.',
    );
  }
  if (tag.inlineTagCandidates.some(({ name }) => name.toLowerCase() === "private")) {
    return summaryMigrationFailure(
      range,
      'The "@summary" prose contains a private marker; review its visibility before moving it into the record header.',
    );
  }
  const recordTag = (record.authoredDocTags ?? []).find((candidate) =>
    RECORD_TAG_NAME_SET.has(candidate.name.toLowerCase()),
  );
  const insertion =
    recordTag === undefined
      ? { reason: 'The record opener for "@summary" could not be located.' }
      : summaryInsertionPoint(source, recordTag);
  const removal = singleLineTagRemovalEdit(source, range);
  const reason = insertion.reason ?? removal.reason;
  if (reason !== undefined || insertion.position === undefined) {
    return summaryMigrationFailure(range, reason ?? "The record opener is ambiguous.");
  }
  const { position } = insertion;
  return {
    edits: [{ start: position, end: position, text: ` - ${summary.trim()}` }, removal.edit].filter(
      (edit): edit is SourceMigrationEdit => edit !== undefined,
    ),
    range,
  };
}

/** Migrates one record summary or returns a review issue. */
function inspectLegacySummary(
  source: string,
  record: ReturnType<typeof createIndex>["records"][number],
): {
  edits: SourceMigrationEdit[];
  issue?: SourceMigrationIssue;
  range?: CssDocConfigMigrationRange;
} {
  const tags = (record.authoredDocTags ?? []).filter((candidate) => isLegacySummaryTag(candidate));
  const tag = tags[0];
  const range = tag?.span === undefined ? undefined : sourceRangeForSpan(source, tag.span);
  if (tag === undefined || range === undefined) return { edits: [] };
  const duplicateReason = duplicateSummaryReason(tags);
  return duplicateReason === undefined
    ? migrateLegacySummary(source, record, tag, range)
    : summaryMigrationFailure(range, duplicateReason);
}

/** Collects record-level edits, issues, and source ranges in document order. */
function collectRecordMigrations(
  index: ReturnType<typeof createIndex>,
  inspect: (record: ReturnType<typeof createIndex>["records"][number]) => {
    edits: SourceMigrationEdit[];
    issue?: SourceMigrationIssue;
    range?: CssDocConfigMigrationRange;
  },
): {
  edits: SourceMigrationEdit[];
  issues: SourceMigrationIssue[];
  ranges: CssDocConfigMigrationRange[];
} {
  const edits: SourceMigrationEdit[] = [];
  const issues: SourceMigrationIssue[] = [];
  const ranges: CssDocConfigMigrationRange[] = [];
  for (const record of index.records) {
    const result = inspect(record);
    edits.push(...result.edits);
    if (result.issue !== undefined) issues.push(result.issue);
    if (result.range !== undefined) ranges.push(result.range);
  }
  return { edits, issues, ranges };
}

/** Returns the first record-name token from a legacy record header. */
function firstHeaderToken(value: string): string {
  const header = value.trimStart();
  let end = 0;
  while (end < header.length && header[end] !== " " && header[end] !== "\t") end++;
  return header.slice(0, end);
}

/** Locates where a record-header privacy marker can be inserted safely. */
function privateMarkerEdit(
  source: string,
  tag: AuthoredDocTag,
): { edit?: SourceMigrationEdit; reason?: string } {
  if (tag.span === undefined) {
    return { reason: 'The record opener for "@visibility" has no source range.' };
  }
  const range = sourceRangeForSpan(source, tag.span);
  if (range === undefined) {
    return { reason: 'The record opener for "@visibility" has no source range.' };
  }
  const headerEnd = range.start + tag.headerText.length;
  if (source.slice(range.start, headerEnd) !== tag.headerText) {
    return { reason: 'The record opener for "@visibility" could not be mapped to its source.' };
  }
  const recordName = firstHeaderToken(tag.argument);
  const tagNameEnd = range.start + tag.name.length + 1;
  const nameStart = source.indexOf(recordName, tagNameEnd);
  const nameEnd = nameStart + recordName.length;
  if (
    !recordName ||
    nameStart < tagNameEnd ||
    nameEnd > headerEnd ||
    source.slice(tagNameEnd, nameStart).trim() !== "" ||
    (nameEnd < headerEnd && source[nameEnd] !== " " && source[nameEnd] !== "\t")
  ) {
    return { reason: 'The record name for "@visibility" could not be mapped safely.' };
  }
  return tag.headerText.includes("{@private}")
    ? {}
    : { edit: { start: nameEnd, end: nameEnd, text: " {@private}" } };
}

/** Removes a standalone visibility line without touching comment framing or adjacent prose. */
function visibilityLineEdit(
  source: string,
  tag: AuthoredDocTag,
  range: CssDocConfigMigrationRange,
): { edit?: SourceMigrationEdit; reason?: string } {
  const { start: lineStart, end: lineEnd, after } = sourceLineBounds(source, range.start);
  const commentPrefix = source.slice(lineStart, range.start).trimEnd();
  const afterHeader = source.slice(range.start + tag.headerText.length, lineEnd).trim();
  const emptyDivider = tag.hasDivider && (afterHeader === "-" || afterHeader === "—");
  if (
    !commentPrefix.endsWith("*") ||
    commentPrefix.slice(0, -1).trim() !== "" ||
    (afterHeader !== "" && !emptyDivider)
  ) {
    return {
      reason: 'The "@visibility" tag isn\'t an isolated comment line; review it manually.',
    };
  }
  return { edit: { start: lineStart, end: after, text: "" } };
}

/** Validates one record's legacy visibility value and ensures it has no attached explanation. */
function validateVisibilityTags(
  tags: readonly AuthoredDocTag[],
): { visibility: "public" | "internal" } | { code: SourceMigrationIssue["code"]; reason: string } {
  const tag = tags[0];
  if (tags.length !== 1) {
    return {
      code: "ambiguous-legacy-syntax",
      reason: 'Multiple "@visibility" tags conflict; resolve the record visibility manually.',
    };
  }
  if (tag === undefined) {
    return {
      code: "unsupported-legacy-syntax",
      reason: 'The legacy "@visibility" tag could not be read; review it manually.',
    };
  }
  const visibility = tag?.argument.trim();
  if (visibility !== "public" && visibility !== "internal") {
    return {
      code: "unsupported-legacy-syntax",
      reason: `The legacy "@visibility" value "${visibility ?? ""}" isn't supported; review it manually.`,
    };
  }
  if (tag?.proseText.trim()) {
    return {
      code: "ambiguous-legacy-syntax",
      reason:
        'The legacy "@visibility" tag has an explanation; preserve or rewrite it separately before removing the tag.',
    };
  }
  return { visibility };
}

/** Resolves the record opener and privacy-marker edit for one visibility value. */
function recordVisibilityMarkerEdit(
  source: string,
  record: ReturnType<typeof createIndex>["records"][number],
  visibility: "public" | "internal",
): { edit?: SourceMigrationEdit; issue?: { code: SourceMigrationIssue["code"]; reason: string } } {
  const recordTag = (record.authoredDocTags ?? []).find((candidate) =>
    RECORD_TAG_NAME_SET.has(candidate.name.toLowerCase()),
  );
  if (recordTag === undefined) {
    return {
      issue: {
        code: "unsupported-legacy-syntax",
        reason: 'The record opener for "@visibility" could not be located safely.',
      },
    };
  }
  if (visibility === "public" && recordTag.headerText.includes("{@private}")) {
    return {
      issue: {
        code: "conflicting-declarations",
        reason:
          'The record has both "@visibility public" and "{@private}"; resolve its visibility manually.',
      },
    };
  }
  if (visibility === "public") return {};
  const marker = privateMarkerEdit(source, recordTag);
  return marker.reason === undefined
    ? { edit: marker.edit }
    : {
        issue: { code: "unsupported-legacy-syntax", reason: marker.reason },
      };
}

/** Migrates one record's legacy visibility declaration or returns a review issue. */
function inspectVisibilityRecord(
  source: string,
  record: ReturnType<typeof createIndex>["records"][number],
): {
  edits: SourceMigrationEdit[];
  issue?: SourceMigrationIssue;
  range?: CssDocConfigMigrationRange;
} {
  const tags = (record.authoredDocTags ?? []).filter(
    (tag) =>
      tag.canonicalName?.toLowerCase() === "visibility" || tag.name.toLowerCase() === "visibility",
  );
  const tag = tags[0];
  if (tag?.span === undefined) return { edits: [] };
  const range = sourceRangeForSpan(source, tag.span);
  if (range === undefined) return { edits: [] };
  const fail = (code: SourceMigrationIssue["code"], reason: string) => ({
    edits: [],
    issue: { code, reason, ...range },
    range,
  });
  const validation = validateVisibilityTags(tags);
  if ("code" in validation) return fail(validation.code, validation.reason);
  const marker = recordVisibilityMarkerEdit(source, record, validation.visibility);
  const removal = visibilityLineEdit(source, tag, range);
  const reason = marker.issue?.reason ?? removal.reason;
  if (reason !== undefined) {
    return fail(marker.issue?.code ?? "ambiguous-legacy-syntax", reason);
  }
  const edits = [marker.edit, removal.edit].filter(
    (edit): edit is SourceMigrationEdit => edit !== undefined,
  );
  return { edits, range };
}

/** Returns the raw label list from a legacy example header when its shape is exact. */
function legacyExampleLabelValues(argument: string): string | undefined {
  const header = argument.trim();
  if (!header.startsWith("labels=[") || !header.endsWith("]")) return undefined;
  const labels = header.slice("labels=[".length, -1);
  return LEGACY_EXAMPLE_LABEL_LIST.test(labels) ? labels : undefined;
}

/** Returns a safe example-tag edit or a reportable unresolved header. */
function inspectLegacyExampleTag(
  source: string,
  tag: AuthoredDocTag,
): { edit?: SourceMigrationEdit; issue?: SourceMigrationIssue } {
  if (tag.canonicalName !== "example") return {};
  if (tag.span === undefined) return {};
  const range = sourceRangeForSpan(source, tag.span);
  if (range === undefined) return {};
  const argument = tag.argument.trim();
  if (argument.startsWith("labels=")) return inspectLegacyExampleLabels(source, tag, range);
  if (tag.hasDivider) return {};
  return addExampleProseDivider(source, tag, range);
}

/** Converts recognized legacy labels or explains why their header needs review. */
function inspectLegacyExampleLabels(
  source: string,
  tag: AuthoredDocTag,
  range: CssDocConfigMigrationRange,
): { edit?: SourceMigrationEdit; issue?: SourceMigrationIssue } {
  const labels = legacyExampleLabelValues(tag.argument);
  const headerEnd = range.start + tag.headerText.length;
  const sourceMatches = source.slice(range.start, headerEnd) === tag.headerText;
  if (labels === undefined || tag.hasDivider || !sourceMatches) {
    return {
      issue: {
        code: "unsupported-legacy-syntax",
        reason: tag.hasDivider
          ? 'The "@example labels=[…] -" header was not recognized as legacy label metadata; review its current body semantics before converting it.'
          : 'The legacy "@example labels=[…]" header could not be converted safely; review its labels and header metadata.',
        ...range,
      },
    };
  }
  return {
    edit: {
      start: range.start,
      end: headerEnd,
      text: `@example ${labels} -`,
    },
  };
}

/** Adds the required divider to an unambiguous legacy example header. */
function addExampleProseDivider(
  source: string,
  tag: AuthoredDocTag,
  range: CssDocConfigMigrationRange,
): { edit?: SourceMigrationEdit; issue?: SourceMigrationIssue } {
  const nameEnd = range.start + tag.name.length + 1;
  if (source.slice(range.start, nameEnd) !== `@${tag.name}`) {
    return {
      issue: {
        code: "unsupported-legacy-syntax",
        reason:
          'The legacy "@example" source range could not be mapped safely; review it manually.',
        ...range,
      },
    };
  }
  return {
    edit: {
      start: nameEnd,
      end: nameEnd,
      text: " -",
    },
  };
}

/** Reports removed inline tags that need a manual rewrite. */
function inspectRemovedInlineTags(source: string, tag: AuthoredDocTag): SourceMigrationIssue[] {
  if (tag.span === undefined) return [];
  const range = sourceRangeForSpan(source, tag.span);
  if (!range) return [];
  const names = new Set(tag.inlineTagCandidates.map(({ name }) => name.toLowerCase()));
  return [
    ...(names.has("label")
      ? [
          {
            code: "unsupported-legacy-syntax" as const,
            reason:
              'The removed "{@label}" inline tag needs manual conversion to positional @example labels.',
            ...range,
          },
        ]
      : []),
    ...(names.has("inheritdoc")
      ? [
          {
            code: "unsupported-legacy-syntax" as const,
            reason:
              'The removed "{@inheritDoc}" inline tag needs manual review; use record-level "@extends" only when it preserves the intended inheritance.',
            ...range,
          },
        ]
      : []),
  ];
}

/** Reports legacy standalone modifier metadata that needs a CSS-backed target. */
function inspectLegacyModifierMetadata(
  source: string,
  index: ReturnType<typeof createIndex>,
): SourceMigrationIssue[] {
  return authoredDocTags(index).flatMap((tag) => {
    const name = tag.name.toLowerCase();
    if ((name !== "interaction" && name !== "alias") || tag.span === undefined) return [];
    const range = sourceRangeForSpan(source, tag.span);
    return range === undefined ? [] : [legacyModifierMetadataIssue(name, range)];
  });
}

/** Builds the review issue for one unsupported standalone modifier metadata tag. */
function legacyModifierMetadataIssue(
  name: string,
  range: CssDocConfigMigrationRange,
): SourceMigrationIssue {
  return {
    code: "ambiguous-legacy-syntax",
    reason:
      name === "interaction"
        ? 'The standalone "@interaction" tag has no CSS-backed modifier target; review and move the hook metadata onto a matching "@modifier" as "{@interaction}".'
        : 'The standalone "@alias" tag does not establish a CSS-backed modifier relationship; review its endpoints before moving it to "{@alias target}" on a matching "@modifier".',
    ...range,
  };
}

/** Migrates unambiguous legacy modifier flags while preserving the original prose. */
function inspectLegacyModifierFlag(
  source: string,
  tag: AuthoredDocTag,
): { edits: SourceMigrationEdit[]; issues: SourceMigrationIssue[] } {
  const empty = { edits: [], issues: [] };
  const marker = LEGACY_MODIFIER_FLAG.exec(tag.proseText.trimStart())?.[0];
  if (!marker) return empty;
  return migrateLegacyModifierFlag(source, tag, marker);
}

/** Maps a modifier flag and its header to source edits. */
function migrateLegacyModifierFlag(
  source: string,
  tag: AuthoredDocTag,
  marker: string,
): { edits: SourceMigrationEdit[]; issues: SourceMigrationIssue[] } {
  const range = tag.span && sourceRangeForSpan(source, tag.span);
  const proseRange = tag.prose?.span && sourceRangeForSpan(source, tag.prose.span);
  if (!range || !proseRange) {
    return legacyModifierFlagIssue(marker, range ?? { start: 0, end: source.length });
  }
  const headerEnd = range.start + tag.headerText.length;
  const insertion = range.start + tag.headerText.trimEnd().length;
  const markerEnd = proseRange.start + marker.length;
  if (
    source.slice(range.start, headerEnd) !== tag.headerText ||
    source.slice(proseRange.start, markerEnd) !== marker
  ) {
    return legacyModifierFlagIssue(marker, range);
  }
  return modifierFlagEdits(source, tag, marker, insertion, proseRange.start);
}

/** Reports a modifier flag whose source cannot be mapped safely. */
function legacyModifierFlagIssue(
  marker: string,
  range: CssDocConfigMigrationRange,
): { edits: SourceMigrationEdit[]; issues: SourceMigrationIssue[] } {
  return {
    edits: [],
    issues: [
      {
        code: "ambiguous-legacy-syntax",
        reason: `The legacy ${marker} modifier marker could not be migrated safely.`,
        ...range,
      },
    ],
  };
}

/** Finds a modifier header and prose range whose source text is unchanged. */
function modifierRelationshipRange(
  source: string,
  tag: AuthoredDocTag,
  prose: string,
): CssDocConfigMigrationRange | undefined {
  const tagRange = tag.span && sourceRangeForSpan(source, tag.span);
  const proseRange = tag.prose?.span && sourceRangeForSpan(source, tag.prose.span);
  if (
    !tagRange ||
    !proseRange ||
    source.slice(tagRange.start, tagRange.start + tag.headerText.length) !== tag.headerText ||
    source.slice(proseRange.start, proseRange.end) !== prose
  ) {
    return undefined;
  }
  return { start: tagRange.start + tag.headerText.trimEnd().length, end: proseRange.end };
}

/** Allows a migrated replacement only when it agrees with CSS-owned canonical metadata. */
function legacyReplacementMatchesCss(
  index: ReturnType<typeof createIndex>,
  record: ReturnType<typeof createIndex>["records"][number],
  sourceSelector: string,
  targetSelector: string,
): boolean {
  const matches = modifiersMatchingSelector(record.entry.modifiers, sourceSelector, (name) =>
    index.matcher.selectorFor(name),
  );
  const replacement = matches[0]?.deprecated;
  if (replacement?.canonicalSource !== "css") return true;
  const cssTarget =
    replacement.target ??
    (replacement.canonical ? index.matcher.selectorFor(replacement.canonical) : undefined);
  if (!cssTarget) return false;
  const cssKey = selectorKey(cssTarget, "modifier");
  const targetKey = selectorKey(targetSelector, "modifier");
  return cssKey.status === "valid" && targetKey.status === "valid" && cssKey.key === targetKey.key;
}

/** Converts a relationship consisting solely of a legacy, unlabelled target link. */
function legacyModifierLinkEdit(
  source: string,
  index: ReturnType<typeof createIndex>,
  record: ReturnType<typeof createIndex>["records"][number],
  tag: AuthoredDocTag,
  prose: string,
): SourceMigrationEdit | undefined {
  const marker = prose.startsWith("@deprecated ") ? "@deprecated" : "@alias";
  const remainder = prose.slice(marker.length).trim();
  const link = CSSDOC_LEGACY_INLINE_LINK.exec(remainder);
  if (link?.[0] !== remainder || !link.groups.reference) return undefined;
  const sourceSelector = legacyEffectSource(index, record, tag.argument.trim());
  const targetSelector = legacyEffectSource(index, record, link.groups.reference);
  if (!sourceSelector || !targetSelector) return undefined;
  if (
    marker === "@deprecated" &&
    !legacyReplacementMatchesCss(index, record, sourceSelector, targetSelector)
  ) {
    return undefined;
  }
  const range = modifierRelationshipRange(source, tag, prose);
  if (!range) return undefined;
  const metadata =
    marker === "@deprecated"
      ? `{@deprecated} {@replacement ${link.groups.reference}}`
      : `{@alias ${link.groups.reference}}`;
  return { ...range, text: ` ${metadata}` };
}

/** Reports legacy relationship prose that needs an explicit 1.0 header and guidance. */
function inspectLegacyModifierRelationship(
  source: string,
  index: ReturnType<typeof createIndex>,
  record: ReturnType<typeof createIndex>["records"][number],
  tag: AuthoredDocTag,
): { edits: SourceMigrationEdit[]; issues: SourceMigrationIssue[] } {
  const empty = { edits: [], issues: [] };
  const prose = tag.proseText.trim();
  if (!CSSDOC_DEPRECATED_ANNOTATION.test(prose) && !CSSDOC_ALIAS_ANNOTATION.test(prose)) {
    return empty;
  }
  if (prose === "@deprecated") return migrateLegacyModifierFlag(source, tag, "@deprecated");
  const edit = legacyModifierLinkEdit(source, index, record, tag, prose);
  if (edit && prose.startsWith("@alias ")) {
    const range = (tag.span && sourceRangeForSpan(source, tag.span)) ?? {
      start: 0,
      end: source.length,
    };
    return {
      edits: [edit],
      issues: [
        {
          code: "ambiguous-legacy-syntax",
          reason:
            "The migrated alias is an authored relationship, not CSS-proven equivalence. Review its endpoints and published output.",
          ...range,
        },
      ],
    };
  }
  if (edit) return { edits: [edit], issues: [] };
  const range = (tag.span && sourceRangeForSpan(source, tag.span)) ?? {
    start: 0,
    end: source.length,
  };
  return {
    edits: [],
    issues: [
      {
        code: "ambiguous-legacy-syntax",
        reason:
          "Legacy modifier relationship prose needs explicit header metadata and review of its guidance.",
        ...range,
      },
    ],
  };
}

/** Collects independent modifier flag and relationship migrations. */
function inspectLegacyModifierSyntax(
  source: string,
  index: ReturnType<typeof createIndex>,
  record: ReturnType<typeof createIndex>["records"][number],
  tag: AuthoredDocTag,
): { edits: SourceMigrationEdit[]; issues: SourceMigrationIssue[] } {
  if (tag.canonicalName !== "modifier" || !tag.hasDivider || tag.headerMetadata.length > 0) {
    return { edits: [], issues: [] };
  }
  const flag = inspectLegacyModifierFlag(source, tag);
  const relationship = inspectLegacyModifierRelationship(source, index, record, tag);
  return {
    edits: [...flag.edits, ...relationship.edits],
    issues: [...flag.issues, ...relationship.issues],
  };
}

/** Migrates a legacy inline effect only when both CSS-backed endpoints are unambiguous. */
function inspectLegacyEffects(
  source: string,
  index: ReturnType<typeof createIndex>,
): { edits: SourceMigrationEdit[]; issues: SourceMigrationIssue[] } {
  return collectAuthoredTagMigrations(source, index, (text, tag, record) =>
    inspectLegacyEffectTag(text, index, record, tag),
  );
}

/** Inspects one modifier tag for an old inline effect. */
function inspectLegacyEffectTag(
  source: string,
  index: ReturnType<typeof createIndex>,
  record: ReturnType<typeof createIndex>["records"][number],
  tag: AuthoredDocTag,
): { edits: SourceMigrationEdit[]; issues: SourceMigrationIssue[] } {
  if (tag.canonicalName !== "modifier" || tag.headerMetadata.length > 0 || !tag.hasDivider) {
    return { edits: [], issues: [] };
  }
  const prose = tag.proseText.trim();
  if (prose !== "@affects" && !prose.startsWith("@affects ")) return { edits: [], issues: [] };
  const edit = legacyEffectEdit(source, index, record, tag, prose);
  if (edit) return { edits: [edit], issues: [] };
  return {
    edits: [],
    issues: [
      {
        code: "ambiguous-legacy-syntax",
        reason:
          "Review the legacy @affects source and target before converting it to a typed @affects block.",
        ...((tag.span && sourceRangeForSpan(source, tag.span)) ?? { start: 0, end: source.length }),
      },
    ],
  };
}

/** Builds an edit only when source ranges and both effect endpoints are reliable. */
function legacyEffectEdit(
  source: string,
  index: ReturnType<typeof createIndex>,
  record: ReturnType<typeof createIndex>["records"][number],
  tag: AuthoredDocTag,
  prose: string,
): SourceMigrationEdit | undefined {
  const range = tag.span && sourceRangeForSpan(source, tag.span);
  const proseRange = tag.prose?.span && sourceRangeForSpan(source, tag.prose.span);
  if (!range || !proseRange || source.slice(proseRange.start, proseRange.end) !== prose) {
    return undefined;
  }
  const selector = legacyEffectSource(index, record, tag.argument.trim());
  const target = legacyEffectTarget(index, prose.slice("@affects".length).trim());
  const lineStart = source.lastIndexOf("\n", range.start - 1) + 1;
  const prefix = source.slice(lineStart, range.start);
  if (
    !selector ||
    !target ||
    prefix.trim() !== "*" ||
    source.slice(range.start, range.start + tag.headerText.length) !== tag.headerText
  ) {
    return undefined;
  }
  const newline = source.includes("\r\n") ? "\r\n" : "\n";
  return {
    start: range.start + tag.headerText.trimEnd().length,
    end: proseRange.end,
    text: `${newline}${prefix}@affects modifier(${selector}) -> ${target}`,
  };
}

/** Resolves the modifier selector against the current CSS-backed record. */
function legacyEffectSource(
  index: ReturnType<typeof createIndex>,
  record: ReturnType<typeof createIndex>["records"][number],
  subject: string,
): string | undefined {
  const selector =
    subject.startsWith(".") || subject.startsWith("[") || subject.startsWith("#")
      ? subject
      : index.matcher.selectorFor(subject);
  const key = selectorKey(selector, "modifier");
  if (key.status !== "valid") return undefined;
  const matches = modifiersMatchingSelector(record.entry.modifiers, key.key, (name) =>
    index.matcher.selectorFor(name),
  );
  return matches.length === 1 ? selector : undefined;
}

/** Resolves the old record.member spelling and retains its effect prose. */
function legacyEffectTarget(
  index: ReturnType<typeof createIndex>,
  text: string,
): string | undefined {
  const emDash = text.indexOf(" — ");
  const hyphen = text.indexOf(" - ");
  const divider = emDash === -1 ? hyphen : hyphen === -1 ? emDash : Math.min(emDash, hyphen);
  const target = (divider === -1 ? text : text.slice(0, divider)).trim();
  const split = target.indexOf(".");
  if (split <= 0) return undefined;
  const records = index.records.filter(
    (candidate) => candidate.entry.name === target.slice(0, split),
  );
  if (records.length !== 1) return undefined;
  const members = legacyEffectTargets(records[0], target.slice(split + 1));
  if (members.length !== 1) return undefined;
  const description = divider === -1 ? "" : text.slice(divider + 3).trim();
  return `${target.slice(0, split)}#${members[0]}${description ? ` - ${description}` : ""}`;
}

/** Finds typed legacy targets without guessing when surface names collide. */
function legacyEffectTargets(
  record: ReturnType<typeof createIndex>["records"][number],
  name: string,
): string[] {
  const parts = record.entry.parts.filter((part) => part.name === name);
  const pseudos = record.entry.pseudoElements.filter((item) => item.name === name);
  const states = record.entry.states.filter((item) => item.name === name);
  if (
    (parts.length > 0 && !record.memberSpans.has(memberKey("part", name))) ||
    (pseudos.length > 0 && !record.memberSpans.has(memberKey("pseudo-element", name))) ||
    (states.length > 0 && !record.memberSpans.has(memberKey("state", name)))
  ) {
    return [];
  }
  return [
    ...parts.map((part) => `part(${part.selector ?? `.${part.name}`})`),
    ...pseudos.map((item) => `pseudo-element(::${item.name})`),
    ...states.map((item) => {
      const selector =
        item.selector ??
        (item.kind === "pseudo-class"
          ? `:${item.name}`
          : item.kind === "custom"
            ? `:state(${item.name})`
            : `.${item.name}`);
      return `state(${selector})`;
    }),
  ];
}

/** Builds source-preserving edits for a verified modifier flag. */
function modifierFlagEdits(
  source: string,
  tag: AuthoredDocTag,
  marker: string,
  insertion: number,
  proseStart: number,
): { edits: SourceMigrationEdit[]; issues: SourceMigrationIssue[] } {
  const markerEnd = proseStart + marker.length;
  const after = source[markerEnd];
  const end = after === " " || after === "\t" ? markerEnd + 1 : markerEnd;
  const markerOnly = tag.proseText.trim() === marker;
  if (markerOnly) {
    return {
      edits: [{ start: insertion, end, text: ` {${marker}}` }],
      issues: [],
    };
  }
  return {
    edits: [
      { start: insertion, end: insertion, text: ` {${marker}}` },
      { start: proseStart, end, text: "" },
    ],
    issues: [],
  };
}

/** Renames a legacy parent-side list to the canonical @member tag. */
function legacyMembersEdit(
  source: string,
  tag: AuthoredDocTag,
  range: CssDocConfigMigrationRange,
): { edit?: SourceMigrationEdit; reason?: string } {
  const names = tag.argument
    .split(",")
    .map((name) => name.trim())
    .filter(Boolean);
  const removal = singleLineTagRemovalEdit(source, range);
  if (
    tag.hasDivider ||
    tag.proseText.trim() !== "" ||
    names.length === 0 ||
    !LEGACY_MEMBER_NAMES.test(tag.argument.trim())
  ) {
    return { reason: "The legacy list is malformed or spans multiple lines." };
  }
  if (removal.edit === undefined) return { reason: removal.reason };

  const lineEnd = Math.min(
    ...["\n", "\r"]
      .map((newline) => source.indexOf(newline, range.start))
      .filter((offset) => offset !== -1),
    source.length,
  );
  const lineEnding = source.slice(lineEnd, removal.edit.end);
  const prefix = source.slice(removal.edit.start, range.start);
  const replacement = `${prefix}@member ${names.join(", ")}`;
  return { edit: { ...removal.edit, text: `${replacement}${lineEnding}` } };
}

/** Migrates legacy parent-side member lists to the canonical @member tag. */
function inspectLegacyMembers(
  source: string,
  index: ReturnType<typeof createIndex>,
): { edits: SourceMigrationEdit[]; issues: SourceMigrationIssue[] } {
  const edits: SourceMigrationEdit[] = [];
  const issues: SourceMigrationIssue[] = [];
  for (const tag of authoredDocTags(index)) {
    if (tag.name.toLowerCase() !== "members" || tag.span === undefined) continue;
    const range = sourceRangeForSpan(source, tag.span);
    if (range === undefined) continue;
    const result = legacyMembersEdit(source, tag, range);
    if (result.edit !== undefined) edits.push(result.edit);
    if (result.reason !== undefined) {
      issues.push({
        code: "unsupported-legacy-syntax",
        reason: `The legacy "@members" list couldn't be migrated safely. ${result.reason} Rewrite it as a comma-separated "@member" list.`,
        ...range,
      });
    }
  }
  return { edits, issues };
}

/** Replaces an unambiguous positional membership restriction with its inline marker. */
function legacyMembershipRestrictionEdit(
  source: string,
  tag: AuthoredDocTag,
  range: CssDocConfigMigrationRange,
): { edit?: SourceMigrationEdit; reason?: string } {
  const argument = tag.argument.trim();
  if (!argument.endsWith(" private")) return {};
  const subjects = argument.slice(0, -" private".length);
  if (tag.hasDivider || tag.proseText.trim() !== "" || !LEGACY_MEMBER_NAMES.test(subjects)) {
    return { reason: "The positional membership marker is combined with unsupported syntax." };
  }
  const argumentStart = source.indexOf(argument, range.start + tag.name.length + 1);
  const markerStart = argumentStart + argument.lastIndexOf("private");
  if (
    argumentStart === -1 ||
    markerStart < range.start ||
    source.slice(markerStart, markerStart + "private".length) !== "private"
  ) {
    return { reason: "The positional membership marker couldn't be mapped to its source." };
  }
  return {
    edit: {
      start: markerStart,
      end: markerStart + "private".length,
      text: "{@restricted}",
    },
  };
}

/** Migrates positional membership restrictions and reports prose that may contain one. */
function inspectLegacyMembershipRestrictions(
  source: string,
  index: ReturnType<typeof createIndex>,
): { edits: SourceMigrationEdit[]; issues: SourceMigrationIssue[] } {
  return collectAuthoredTagMigrations(source, index, inspectLegacyMembershipTag);
}

/** Collects independent membership and selector-name migrations. */
function inspectLegacyNames(
  source: string,
  index: ReturnType<typeof createIndex>,
): { edits: SourceMigrationEdit[]; issues: SourceMigrationIssue[] } {
  const membership = inspectLegacyMembershipRestrictions(source, index);
  const surfaces = collectAuthoredTagMigrations(source, index, inspectLegacySurfaceAlias);
  return {
    edits: [...membership.edits, ...surfaces.edits],
    issues: [...membership.issues, ...surfaces.issues],
  };
}

/** Separates a legacy surface argument from trailing header metadata. */
function legacySurfaceArgument(
  tag: AuthoredDocTag,
): { argument: string; metadataSuffixValid: boolean } | undefined {
  const first = tag.headerMetadata.at(0);
  if (first === undefined) return { argument: tag.argument.trim(), metadataSuffixValid: true };
  const argumentOffset = tag.headerText.indexOf(tag.argument);
  if (argumentOffset === -1 || first.start < argumentOffset) return undefined;
  const argument = tag.argument.slice(0, first.start - argumentOffset).trim();
  let suffix = tag.headerText.slice(first.start);
  for (const metadata of tag.headerMetadata.toReversed()) {
    const start = metadata.start - first.start;
    const end = metadata.end - first.start;
    suffix = suffix.slice(0, start) + suffix.slice(end);
  }
  return { argument, metadataSuffixValid: suffix.trim() === "" };
}

/** Migrates positional surface names only when the CSS distinguishes them from descendants. */
function legacySurfaceAliasArgument(tag: AuthoredDocTag):
  | {
      kind: "part" | "wrapper" | "modifier";
      argument: string;
      selector: string;
      match: RegExpExecArray;
      metadataSuffixValid: boolean;
    }
  | undefined {
  if (tag.name !== "part" && tag.name !== "wrapper" && tag.name !== "modifier") {
    return undefined;
  }
  if (tag.headerMetadata.some((metadata) => metadata.tag === "as")) return undefined;
  const parsed = legacySurfaceArgument(tag);
  if (!parsed) return undefined;
  const { argument, metadataSuffixValid } = parsed;
  const match = LEGACY_SURFACE_ALIAS.exec(argument);
  if (!match) return undefined;
  const selector = argument.slice(0, match.index).trimEnd();
  if (!selector || LEGACY_TRAILING_COMBINATOR.test(selector)) return undefined;
  return { kind: tag.name, argument, selector, match, metadataSuffixValid };
}

/** Maps a confirmed legacy alias to its original source. */
function legacySurfaceAliasEdit(
  source: string,
  tag: AuthoredDocTag,
  argument: string,
  match: RegExpExecArray,
): SourceMigrationEdit | undefined {
  const offset = tag.headerText.lastIndexOf(argument);
  const start =
    offset === -1 ? undefined : sourceOffsetFromTagText(source, tag, offset + match.index);
  if (start === undefined || source.slice(start, start + match[0].length) !== match[0]) {
    return undefined;
  }
  return { start, end: start + match[0].length, text: ` {@as ${match[0].trim()}}` };
}

/** Checks CSS evidence and reports ambiguous positional surface names. */
function legacySurfaceFullMatch(
  candidate: NonNullable<ReturnType<typeof legacySurfaceAliasArgument>>,
  selectors: readonly string[],
): ReturnType<typeof matchSelectorSubject> {
  if (
    candidate.kind === "modifier" &&
    selectorKey(candidate.argument, candidate.kind).status === "invalid"
  ) {
    return "missing";
  }
  return matchSelectorSubject(candidate.argument, selectors, candidate.kind);
}

/** Checks CSS evidence and reports ambiguous positional surface names. */
function inspectLegacySurfaceAlias(
  source: string,
  tag: AuthoredDocTag,
  record: ReturnType<typeof createIndex>["records"][number],
): { edits: SourceMigrationEdit[]; issues: SourceMigrationIssue[] } {
  const empty = { edits: [], issues: [] };
  const candidate = legacySurfaceAliasArgument(tag);
  if (!candidate) return empty;
  const { kind, argument, selector, match } = candidate;
  const range = tag.span && sourceRangeForSpan(source, tag.span);
  if (!range) return empty;
  if (!candidate.metadataSuffixValid) {
    return {
      edits: [],
      issues: [
        {
          code: "ambiguous-legacy-syntax",
          reason: "Surface metadata is interleaved with the subject; review the positional name.",
          ...range,
        },
      ],
    };
  }
  const selectors = record.selectorSources ?? [];
  const full = legacySurfaceFullMatch(candidate, selectors);
  const prefix = matchSelectorSubject(selector, selectors, kind);
  const edit =
    full === "missing" && prefix === "found"
      ? legacySurfaceAliasEdit(source, tag, argument, match)
      : undefined;
  if (edit) return { edits: [edit], issues: [] };
  if (full === "found" && prefix !== "found") return empty;
  return {
    edits: [],
    issues: [
      {
        code: "ambiguous-legacy-syntax",
        reason:
          "The trailing name may be a positional alias or a descendant selector. Review the CSS and use {@as name} only for an alias.",
        ...range,
      },
    ],
  };
}

/** Inspects one membership tag for a positional restriction marker or ambiguity. */
function inspectLegacyMembershipTag(
  source: string,
  tag: AuthoredDocTag,
): { edits: SourceMigrationEdit[]; issues: SourceMigrationIssue[] } {
  if (tag.canonicalName !== "member" && tag.canonicalName !== "memberOf") {
    return { edits: [], issues: [] };
  }
  if (tag.span === undefined) return { edits: [], issues: [] };
  const range = sourceRangeForSpan(source, tag.span);
  if (range === undefined) return { edits: [], issues: [] };
  const result = legacyMembershipRestrictionEdit(source, tag, range);
  const reason = result.reason ?? positionalMembershipProseReason(tag);
  return {
    edits: result.edit === undefined ? [] : [result.edit],
    issues:
      reason === undefined
        ? []
        : [
            {
              code: "ambiguous-legacy-syntax",
              reason: `${reason} Review the relationship and use "{@restricted}" when it is a usage constraint.`,
              ...range,
            },
          ],
  };
}

/** Returns a warning for prose that resembles a legacy positional restriction. */
function positionalMembershipProseReason(tag: AuthoredDocTag): string | undefined {
  return tag.proseText.trimEnd().endsWith(" private")
    ? "A trailing `private` in membership prose is ambiguous between authored text and legacy metadata."
    : undefined;
}

/** Creates a source-mapped migration issue for one nested structure restriction. */
function structureRestrictionIssue(
  range: CssDocConfigMigrationRange,
  reason: string,
): SourceMigrationIssue {
  return {
    code: "unsupported-legacy-syntax",
    reason,
    start: range.start,
    end: range.end,
  };
}

/** Rewrites a supported legacy marker on one nested structure member reference. */
function legacyStructureRestrictionEdit(
  source: string,
  tag: AuthoredDocTag,
  range: CssDocConfigMigrationRange,
  rule: AtRule,
): { edit?: SourceMigrationEdit; issue?: SourceMigrationIssue } {
  const params = rule.params.trimEnd();
  if (!params.endsWith(" private")) return {};
  if (!LEGACY_STRUCTURE_MEMBER_ARGUMENT.test(params)) {
    return {
      issue: structureRestrictionIssue(
        range,
        "The nested @member restriction uses unsupported syntax; rewrite it with the trailing `restricted` keyword.",
      ),
    };
  }
  const start = rule.source?.start?.offset;
  if (start === undefined) {
    return {
      issue: structureRestrictionIssue(
        range,
        "The nested @member restriction couldn't be mapped to its source.",
      ),
    };
  }
  const paramsStart = start + 1 + rule.name.length + (rule.raws.afterName?.length ?? 0);
  const rawParams = tag.text.slice(paramsStart, paramsStart + rule.params.length);
  const markerStart = params.lastIndexOf("private");
  if (
    rawParams !== rule.params ||
    tag.text.slice(paramsStart + markerStart, paramsStart + markerStart + 7) !== "private"
  ) {
    return {
      issue: structureRestrictionIssue(
        range,
        "The nested @member restriction couldn't be mapped to its source.",
      ),
    };
  }
  const sourceStart = sourceOffsetFromTagText(source, tag, paramsStart + markerStart);
  if (sourceStart === undefined) {
    return {
      issue: structureRestrictionIssue(
        range,
        "The nested @member restriction couldn't be mapped to its source.",
      ),
    };
  }
  return {
    edit: {
      start: sourceStart,
      end: sourceStart + "private".length,
      text: "restricted",
    },
  };
}

/** Inspects one structure tag for safely migratable nested restriction markers. */
function inspectLegacyStructureRestrictionTag(
  source: string,
  tag: AuthoredDocTag,
): { edits: SourceMigrationEdit[]; issues: SourceMigrationIssue[] } {
  if (tag.canonicalName !== "structure" || tag.span === undefined) {
    return { edits: [], issues: [] };
  }
  const range = sourceRangeForSpan(source, tag.span);
  if (range === undefined) return { edits: [], issues: [] };
  try {
    const edits: SourceMigrationEdit[] = [];
    const issues: SourceMigrationIssue[] = [];
    parsePostcss(tag.text).walkAtRules((rule) => {
      if (rule.name.toLowerCase() !== "member") return;
      const result = legacyStructureRestrictionEdit(source, tag, range, rule);
      if (result.edit !== undefined) edits.push(result.edit);
      if (result.issue !== undefined) issues.push(result.issue);
    });
    return { edits, issues };
  } catch (error) {
    if (!(error instanceof Error) || error.name !== "CssSyntaxError") throw error;
    return tag.text.includes("private")
      ? {
          edits: [],
          issues: [
            structureRestrictionIssue(
              range,
              "The @structure body couldn't be parsed to locate a legacy restriction safely.",
            ),
          ],
        }
      : { edits: [], issues: [] };
  }
}

/** Migrates legacy restriction markers on nested @member structure references. */
function inspectLegacyStructureRestrictions(
  source: string,
  index: ReturnType<typeof createIndex>,
): { edits: SourceMigrationEdit[]; issues: SourceMigrationIssue[] } {
  return collectAuthoredTagMigrations(source, index, inspectLegacyStructureRestrictionTag);
}

/** Migrates legacy example-label headers and reports removed inline label tags. */
function inspectLegacyExampleSyntax(
  source: string,
  index: ReturnType<typeof createIndex>,
): { edits: SourceMigrationEdit[]; issues: SourceMigrationIssue[] } {
  return collectAuthoredTagMigrations(source, index, inspectLegacyExampleTagMigration);
}

/** Reports removed numbered legends without guessing their attachment or precedence. */
function inspectLegacyAnnotationLegends(source: string): SourceMigrationIssue[] {
  const issues: SourceMigrationIssue[] = [];
  try {
    parsePostcss(source).walkComments((comment) => {
      const start = comment.source?.start?.offset;
      const end = comment.source?.end?.offset;
      if (start === undefined || end === undefined) throw new Error("Missing CSS comment offsets.");
      const raw = source.slice(start, end);
      if (!raw.startsWith("/**")) {
        const firstLine = comment.text.trimStart().split("\n", 1)[0].trimEnd();
        if (firstHeaderToken(firstLine).toLowerCase() === "@annotations") {
          issues.push(annotationLegendIssue(start, end));
        }
        return;
      }
      for (const block of collectDocCommentBlocks(raw)) {
        const firstLine = block.text.split("\n", 1)[0].trimEnd();
        if (firstHeaderToken(firstLine).toLowerCase() !== "@annotations") continue;
        issues.push(annotationLegendIssue(start + block.start, start + block.end));
      }
    });
  } catch (error) {
    if (!(error instanceof Error) || error.name !== "CssSyntaxError") throw error;
  }
  return issues;
}

/** Builds the review issue for an annotation legend. */
function annotationLegendIssue(start: number, end: number): SourceMigrationIssue {
  return {
    code: "unsupported-legacy-syntax",
    reason:
      'The legacy "@annotations" legend was removed; convert its rows to "@annotation ID - text" and review references and precedence.',
    start,
    end,
  };
}

/** Combines example-header edits with removed-inline-label diagnostics for one tag. */
function inspectLegacyExampleTagMigration(
  source: string,
  tag: AuthoredDocTag,
): { edits: SourceMigrationEdit[]; issues: SourceMigrationIssue[] } {
  const exampleTag = inspectLegacyExampleTag(source, tag);
  const inlineIssues = inspectRemovedInlineTags(source, tag);
  return {
    edits: exampleTag.edit === undefined ? [] : [exampleTag.edit],
    issues: [...(exampleTag.issue === undefined ? [] : [exampleTag.issue]), ...inlineIssues],
  };
}

/** Reports 1.0 missing-divider diagnostics that do not belong to an ambiguous remarks block. */
function inspectMissingProseDividers(
  source: string,
  index: ReturnType<typeof createIndex>,
  reviewedOrMigratedTags: readonly CssDocConfigMigrationRange[],
): SourceMigrationIssue[] {
  const issues: SourceMigrationIssue[] = [];
  for (const diagnostic of lintModel(index)) {
    if (diagnostic.rule !== "missing-prose-divider" || diagnostic.span === undefined) continue;
    const range = sourceRangeForSpan(source, diagnostic.span);
    if (range === undefined) continue;
    if (
      reviewedOrMigratedTags.some(
        ({ start, end }) =>
          range.start >= start && (range.start < end || (start === end && range.start === start)),
      )
    ) {
      continue;
    }
    issues.push({
      code: "unsupported-legacy-syntax",
      reason: `The 1.0 parser requires an explicit prose divider here: ${diagnostic.message}`,
      ...range,
    });
  }
  return issues;
}

/** Reports legacy modifier annotations that no longer contribute to the resolved CSS surface. */
function inspectUnbackedLegacyModifiers(
  source: string,
  index: ReturnType<typeof createIndex>,
): SourceMigrationIssue[] {
  return lintModel(index).flatMap((diagnostic) => {
    if (
      diagnostic.rule !== "surface-not-found" ||
      diagnostic.tag !== "modifier" ||
      diagnostic.span === undefined
    ) {
      return [];
    }
    const range = sourceRangeForSpan(source, diagnostic.span);
    return range
      ? [
          {
            code: "unsupported-legacy-syntax" as const,
            reason:
              "This modifier has no matching CSS selector and will no longer appear in the resolved 1.0 surface. Review the annotation and its published output.",
            ...range,
          },
        ]
      : [];
  });
}

/** Reports source grammar that the 1.0 parser cannot safely migrate automatically. */
function inspectLegacyTagSyntax(source: string): SourceSyntaxInspection {
  try {
    const index = createIndex(source);
    const ambiguous = inspectAmbiguousRemarks(source, index);
    const safeTags = inspectSafeLegacyProseTags(source, index);
    const summaries = collectRecordMigrations(index, (record) =>
      inspectLegacySummary(source, record),
    );
    const visibility = collectRecordMigrations(index, (record) =>
      inspectVisibilityRecord(source, record),
    );
    const members = inspectLegacyMembers(source, index);
    const names = inspectLegacyNames(source, index);
    const structureRestrictions = inspectLegacyStructureRestrictions(source, index);
    const examples = inspectLegacyExampleSyntax(source, index);
    const modifiers = collectAuthoredTagMigrations(source, index, (text, tag, record) =>
      inspectLegacyModifierSyntax(text, index, record, tag),
    );
    const effects = inspectLegacyEffects(source, index);
    return {
      parseable: true,
      edits: [
        ...safeTags.edits,
        ...summaries.edits,
        ...visibility.edits,
        ...members.edits,
        ...names.edits,
        ...structureRestrictions.edits,
        ...examples.edits,
        ...modifiers.edits,
        ...effects.edits,
      ],
      issues: [
        ...ambiguous.issues,
        ...inspectLegacyUnsupportedTags(source, index),
        ...inspectLegacyModifierMetadata(source, index),
        ...inspectUnbackedLegacyModifiers(source, index),
        ...summaries.issues,
        ...visibility.issues,
        ...members.issues,
        ...names.issues,
        ...structureRestrictions.issues,
        ...examples.issues,
        ...modifiers.issues,
        ...effects.issues,
        ...inspectMissingProseDividers(source, index, [
          ...ambiguous.ranges,
          ...safeTags.ranges,
          ...summaries.ranges,
          ...visibility.ranges,
          ...examples.edits,
          ...examples.issues,
        ]),
      ],
    };
  } catch (error) {
    if (!(error instanceof Error) || error.name !== "CssSyntaxError") throw error;
    return unparseableLegacyTagSyntax(source);
  }
}

/** Reports a source file that cannot be parsed for safe doc-tag migration. */
function unparseableLegacyTagSyntax(source: string): SourceSyntaxInspection {
  return {
    parseable: false,
    edits: [],
    issues: [
      {
        code: "unsupported-legacy-syntax",
        reason: "The CSS source could not be parsed for 1.0 doc-tag migration; review it manually.",
        start: 0,
        end: source.length,
      },
    ],
  };
}

/** Reports source-local grammar errors without assuming project reference completeness. */
function migratedGrammarIssues(source: string, path: string): CssDocConfigMigrationIssue[] {
  const index = createIndex(source);
  const grammarErrors = new Set([
    "malformed-tag-header",
    "missing-prose-divider",
    "duplicate-singleton-tag",
    "duplicate-singleton-metadata",
    "invalid-surface-subject",
  ]);
  return lintModel(index).flatMap((diagnostic) => {
    if (!grammarErrors.has(diagnostic.rule)) return [];
    const range = diagnostic.span && sourceRangeForSpan(source, diagnostic.span);
    if (range === undefined) {
      throw new Error(`Cannot map migrated diagnostic ${diagnostic.rule} in ${path}.`);
    }
    return [
      migrationIssue(
        path,
        "unsupported-legacy-syntax",
        `The migrated source fails the 1.0 ${diagnostic.rule} rule: ${diagnostic.message}`,
        range,
      ),
    ];
  });
}

/** Replacements for record and metadata aliases removed after 0.19. */
const PRE_020_TAG_REPLACEMENTS: Readonly<Record<string, string>> = {
  rule: "@component",
  layout: "@component",
  class: "@selector",
  alpha: "@stage alpha",
  beta: "@stage beta",
  experimental: "@stage experimental",
  stable: "@stage stable",
  internal: "@visibility internal",
  public: "@visibility public",
};

/** Makes removed tag names visible to the shared structure-boundary scanner. */
function pre020Configuration(): CssDocConfiguration {
  const configuration = new CssDocConfiguration();
  for (const name of [
    ...Object.keys(PRE_020_TAG_REPLACEMENTS),
    ...Object.keys(LEGACY_REMARK_TAGS),
  ]) {
    if (configuration.tryGetTagDefinition(name) === undefined) {
      configuration.addTagDefinition(
        new CssDocTagDefinition({ tagName: name, syntaxKind: "block" }),
      );
    }
  }
  return configuration;
}

/** Reports legacy-looking lines retained inside structure rather than guessing whether they are CSS. */
function inspectPre020Structure(
  block: DocCommentBlock,
  commentStart: number,
  issues: SourceMigrationIssue[],
): void {
  if (firstHeaderToken(block.text.split("\n", 1)[0].trimEnd()).toLowerCase() !== "@structure") {
    return;
  }
  let offset = 0;
  for (const line of block.text.split("\n")) {
    const trimmed = line.trimStart().trimEnd();
    const token = firstHeaderToken(trimmed);
    const name = token.slice(1).toLowerCase();
    if (
      token.startsWith("@") &&
      (Object.hasOwn(PRE_020_TAG_REPLACEMENTS, name) || Object.hasOwn(LEGACY_REMARK_TAGS, name))
    ) {
      const start = offset + line.length - line.trimStart().length;
      const range = blockSourceRange(block, start, start + token.length);
      issues.push({
        code: "ambiguous-legacy-syntax",
        reason: `The legacy ${token} tag may be a CSS at-rule in @structure; review and migrate it manually if it is documentation.`,
        start: commentStart + range.start,
        end: commentStart + range.end,
      });
    }
    offset += line.length + 1;
  }
}

/** Validates the original source range of a legacy tag. */
function pre020TagRange(
  source: string,
  commentStart: number,
  block: DocCommentBlock,
  token: string,
): { start: number; end: number } {
  const start = commentStart + block.start;
  const end = start + token.length;
  if (source.slice(start, end) !== token) throw new Error("Cannot map legacy tag to source.");
  return { start, end };
}

/** Converts unambiguous legacy prose immediately after a structure block. */
function inspectPre020StructureFollower(
  source: string,
  commentStart: number,
  previous: DocCommentBlock | undefined,
  block: DocCommentBlock,
  inRecord: boolean,
  edits: SourceMigrationEdit[],
  issues: SourceMigrationIssue[],
): void {
  if (
    !inRecord ||
    !previous ||
    firstHeaderToken(previous.text.split("\n", 1)[0].trimEnd()).toLowerCase() !== "@structure"
  ) {
    return;
  }
  const token = firstHeaderToken(block.text.split("\n", 1)[0].trimEnd());
  const kind = LEGACY_REMARK_TAGS[token.slice(1).toLowerCase()];
  if (kind === undefined) return;
  const { start, end } = pre020TagRange(source, commentStart, block, token);
  if (!block.text.slice(token.length).trim()) {
    issues.push({
      code: "unsupported-legacy-syntax",
      reason: `The empty legacy ${token} tag after @structure needs manual review.`,
      start,
      end,
    });
    return;
  }
  edits.push({ start, end, text: `@remarks ${kind}${block.header === undefined ? " -" : ""}` });
}

/** Applies a legacy alias rewrite while retaining its comment-relative source range. */
function inspectPre020Block(
  source: string,
  commentStart: number,
  block: DocCommentBlock,
  inRecord: boolean,
  conflictingFlags: ReadonlySet<string>,
  edits: SourceMigrationEdit[],
  issues: SourceMigrationIssue[],
): boolean {
  const header = block.text.split("\n", 1)[0].trimEnd();
  const token = firstHeaderToken(header);
  const name = token.slice(1).toLowerCase();
  const record = inRecord || RECORD_TAG_NAME_SET.has(name) || name === "rule" || name === "layout";
  if (!record || !Object.hasOwn(PRE_020_TAG_REPLACEMENTS, name)) return record;
  const { start, end } = pre020TagRange(source, commentStart, block, token);
  if (conflictingFlags.has(name)) {
    issues.push({
      code: "ambiguous-legacy-syntax",
      reason: `The legacy ${token} flag conflicts with another metadata tag; review it before conversion.`,
      start,
      end,
    });
    return record;
  }
  if (!["rule", "layout", "class"].includes(name) && block.text.trim() !== token) {
    issues.push({
      code: "ambiguous-legacy-syntax",
      reason: `The legacy ${token} flag has additional content; review it before conversion.`,
      start,
      end: commentStart + block.end,
    });
    return record;
  }
  edits.push({ start, end, text: PRE_020_TAG_REPLACEMENTS[name] });
  if (name === "layout") {
    issues.push({
      code: "manual-integration-update",
      reason: "The legacy @layout record becomes a component; review its changed record kind.",
      start,
      end,
    });
  }
  return record;
}

/** Migrates aliases from older doc comments without scanning prose or fenced examples. */
function inspectPre020Tags(source: string): {
  edits: SourceMigrationEdit[];
  issues: SourceMigrationIssue[];
} {
  const edits: SourceMigrationEdit[] = [];
  const issues: SourceMigrationIssue[] = [];
  const configuration = pre020Configuration();
  try {
    parsePostcss(source).walkComments((comment) => {
      const start = comment.source?.start?.offset;
      const end = comment.source?.end?.offset;
      if (start === undefined || end === undefined) throw new Error("Missing CSS comment offsets.");
      const raw = source.slice(start, end);
      if (!raw.startsWith("/**")) return;
      const blocks = collectDocCommentBlocks(raw, configuration);
      const names = blocks.map((block) =>
        firstHeaderToken(block.text.split("\n", 1)[0].trimEnd()).slice(1).toLowerCase(),
      );
      const conflictingFlags = new Set<string>();
      for (const group of [
        ["alpha", "beta", "experimental", "stable", "stage"],
        ["internal", "public", "visibility"],
      ]) {
        if (names.filter((name) => group.includes(name)).length > 1) {
          for (const name of group) conflictingFlags.add(name);
        }
      }
      let inRecord = false;
      let previous: DocCommentBlock | undefined;
      for (const block of blocks) {
        inspectPre020Structure(block, start, issues);
        inspectPre020StructureFollower(source, start, previous, block, inRecord, edits, issues);
        inRecord = inspectPre020Block(
          source,
          start,
          block,
          inRecord,
          conflictingFlags,
          edits,
          issues,
        );
        previous = block;
      }
    });
  } catch (error) {
    if (!(error instanceof Error) || error.name !== "CssSyntaxError") throw error;
    return { edits: [], issues: [] };
  }
  return { edits, issues };
}

/** Migrates safe source edits and reports legacy grammar requiring author review. */
export function migrateCssDocDirectivesText(
  source: string,
  options: CssDocDirectiveMigrationOptions,
): CssDocConfigMigrationResult {
  assertCssDocConfigSourceVersion(options.sourceVersion);
  const previous = priorDirectiveMigrationResult(source, options);
  if (previous !== undefined) return previous;
  const { path, sourceVersion } = options;
  const beforeSha256 = sha256(source);
  const pre020 = sourceVersion === "0.20.x" ? { edits: [], issues: [] } : inspectPre020Tags(source);
  const initial = applySourceMigration(source, pre020.edits, pre020.issues, path);
  const initialIssues = initial.issues.map((issue) => {
    if (!issue.range) throw new Error(`Missing legacy migration issue range in ${path}.`);
    return { code: issue.code, reason: issue.reason, ...issue.range };
  });
  const { edits: directiveEdits, issues: directiveIssues } = inspectDirectiveRules(initial.content);
  const syntax = inspectLegacyTagSyntax(initial.content);
  const migrated = applySourceMigration(
    initial.content,
    [...directiveEdits, ...syntax.edits],
    [
      ...initialIssues,
      ...directiveIssues,
      ...syntax.issues,
      ...inspectLegacyAnnotationLegends(initial.content),
    ],
    path,
  );
  const issues = syntax.parseable
    ? [...migrated.issues, ...migratedGrammarIssues(migrated.content, path)]
    : migrated.issues;
  return migrationOutcome(source, migrated.content, path, sourceVersion, beforeSha256, issues);
}

/** Location of the cssdoc rule's host-specific option object. */
interface HostRuleOptionsLocation {
  options: Record<string, unknown>;
  path: JSONPath;
}

/** Finds each statically configured cssdoc authoring rule in a host config tree. */
function findHostRuleOptions(
  value: unknown,
  path: JSONPath = [],
  found: HostRuleOptionsLocation[] = [],
): HostRuleOptionsLocation[] {
  if (Array.isArray(value)) {
    value.forEach((item, index) => findHostRuleOptions(item, [...path, index], found));
    return found;
  }
  if (!isRecord(value)) return found;
  const location = hostRuleOptionsLocation(value, path);
  if (location !== undefined) found.push(location);
  for (const [key, child] of Object.entries(value)) {
    if (key !== "rules") findHostRuleOptions(child, [...path, key], found);
  }
  return found;
}

/** Extracts the option object for one host rule block, if it has a static shape. */
function hostRuleOptionsLocation(
  value: Record<string, unknown>,
  path: JSONPath,
): HostRuleOptionsLocation | undefined {
  const { rules } = value;
  if (!isRecord(rules) || !Object.hasOwn(rules, "cssdoc/valid-doc-comments")) return undefined;
  const rulePath = [...path, "rules", "cssdoc/valid-doc-comments"];
  const ruleOptions = rules["cssdoc/valid-doc-comments"];
  if (Array.isArray(ruleOptions) && isRecord(ruleOptions[1])) {
    return { options: ruleOptions[1], path: [...rulePath, 1] };
  }
  return isRecord(ruleOptions) ? { options: ruleOptions, path: rulePath } : undefined;
}

/** Migrates one cssdoc rule option block using config-equivalent mappings. */
function migrateHostRuleOptions(
  source: string,
  location: HostRuleOptionsLocation,
  path: string,
  issues: CssDocConfigMigrationIssue[],
): string {
  const { options, path: optionsPath } = location;
  if (!isRecord(options.rules)) return source;
  let content = migrateExactRuleMap(source, options.rules, [...optionsPath, "rules"], path, issues);
  content = migrateScopedRuleMap(content, options, optionsPath, path, issues);
  reportAmbiguousAliasRule(content, options, optionsPath, path, issues);
  return content;
}

/** Reports host tag scopes that have no equivalent in the 1.0 grammar. */
function reportRemovedHostTagSettings(
  source: string,
  options: Record<string, unknown>,
  optionsPath: JSONPath,
  path: string,
  issues: CssDocConfigMigrationIssue[],
): void {
  if (!isRecord(options.ruleSeveritiesByTag)) return;
  for (const key of Object.keys(options.ruleSeveritiesByTag)) {
    const bare = key.startsWith("@") ? key.slice(1) : key;
    if (LEGACY_REMOVED_TAG_SETTINGS.has(bare.toLowerCase())) {
      reportRemovedTagSetting(source, key, optionsPath, path, issues);
    }
  }
}

/** Reports unknown or usage-only names in supported host rule-option maps. */
function reportUnknownHostRuleOptions(
  source: string,
  host: CssDocHostConfigMigrationOptions["host"],
  locations: readonly HostRuleOptionsLocation[],
  path: string,
  issues: CssDocConfigMigrationIssue[],
): void {
  for (const { options, path: optionsPath } of locations) {
    reportRemovedSummaryConflictRule(source, options, optionsPath, path, issues);
    reportRemovedHostTagSettings(source, options, optionsPath, path, issues);
    if (!isRecord(options.rules)) continue;
    reportUnknownHostRuleMap(source, host, options.rules, optionsPath, path, issues);
  }
}

/** Reports unknown rule names in one host options map. */
function reportUnknownHostRuleMap(
  source: string,
  host: CssDocHostConfigMigrationOptions["host"],
  rules: Record<string, unknown>,
  optionsPath: JSONPath,
  path: string,
  issues: CssDocConfigMigrationIssue[],
): void {
  for (const rule of Object.keys(rules)) {
    if (rule === "record-summary-conflict") continue;
    if (AUTHOR_RULE_NAME_SET.has(rule) || LEGACY_CONFIG_RULE_NAME_SET.has(rule)) continue;
    issues.push(
      migrationIssue(
        path,
        "unsupported-config-setting",
        `${host} cssdoc rule options contain unrecognized authoring rule "${rule}"; review the mapping.`,
        sourceKeyRange(source, [...optionsPath, "rules", rule]) ??
          sourceRange(source, [...optionsPath, "rules", rule]),
      ),
    );
  }
}

/** Reports ESLint rule and preset names removed by the 1.0 severity split. */
function reportRemovedEslintIntegration(
  source: string,
  value: unknown,
  path: string,
  issues: CssDocConfigMigrationIssue[],
  at: JSONPath = [],
): void {
  if (
    typeof value === "string" &&
    ["cssdoc/strict", "cssdoc/relaxed", "plugin:cssdoc/strict", "plugin:cssdoc/relaxed"].includes(
      value,
    )
  ) {
    issues.push(
      migrationIssue(
        path,
        "manual-integration-update",
        `Replace the removed ESLint ${value} preset with recommended and set rule severities in cssdoc.json.`,
        sourceRange(source, at),
      ),
    );
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((item, index) =>
      reportRemovedEslintIntegration(source, item, path, issues, [...at, index]),
    );
    return;
  }
  if (!isRecord(value)) return;
  for (const [key, item] of Object.entries(value)) {
    const itemPath = [...at, key];
    if (key === "cssdoc/valid-doc-comments" && at.at(-1) === "rules") {
      issues.push(
        migrationIssue(
          path,
          "manual-integration-update",
          "Replace ESLint cssdoc/valid-doc-comments with cssdoc/doc-errors and cssdoc/doc-warnings; configure both with identical options and set cssdoc severities in cssdoc.json.",
          sourceKeyRange(source, itemPath) ?? sourceRange(source, itemPath),
        ),
      );
    }
    reportRemovedEslintIntegration(source, item, path, issues, itemPath);
  }
}

/** Migrates supported rule options and records invalid JSONC without changing it. */
function migrateHostConfigContent(
  source: string,
  options: CssDocHostConfigMigrationOptions,
  issues: CssDocConfigMigrationIssue[],
): string {
  const parseErrors: ParseError[] = [];
  const value: unknown = parse(source, parseErrors, { allowTrailingComma: true });
  if (
    parseErrors.length > 0 ||
    (!isRecord(value) && !(options.host === "eslint" && Array.isArray(value)))
  ) {
    reportInvalidConfig(options.path, parseErrors, issues);
    return source;
  }
  let content = source;
  for (const location of findHostRuleOptions(value)) {
    content = migrateHostRuleOptions(content, location, options.path, issues);
  }
  const finalParseErrors: ParseError[] = [];
  const migratedValue: unknown = parse(content, finalParseErrors, { allowTrailingComma: true });
  if (finalParseErrors.length === 0) {
    reportUnknownHostRuleOptions(
      content,
      options.host,
      findHostRuleOptions(migratedValue),
      options.path,
      issues,
    );
    if (options.host === "eslint") {
      reportRemovedEslintIntegration(content, migratedValue, options.path, issues);
    }
  }
  return content;
}

/** Converts rule options in static ESLint or Stylelint JSON/JSONC files. */
export function migrateCssDocHostConfigText(
  source: string,
  options: CssDocHostConfigMigrationOptions,
): CssDocConfigMigrationResult {
  assertCssDocConfigSourceVersion(options.sourceVersion);
  const previous = priorDirectiveMigrationResult(source, options);
  if (previous !== undefined) return previous;
  const beforeSha256 = sha256(source);
  const issues: CssDocConfigMigrationIssue[] = [];
  const isStaticConfig = HOST_CONFIG_JSON_PATH.test(options.path);
  const content = isStaticConfig ? migrateHostConfigContent(source, options, issues) : source;
  if (!isStaticConfig) {
    issues.push(
      migrationIssue(
        options.path,
        "dynamic-host-config",
        `${options.host} host configs must be static JSON or JSONC for automated migration; review dynamic configuration manually.`,
      ),
    );
  }
  return migrationOutcome(
    source,
    content,
    options.path,
    options.sourceVersion,
    beforeSha256,
    issues,
  );
}
