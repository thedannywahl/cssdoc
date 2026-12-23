import {
  blockSourceRange,
  collectDocCommentBlocks,
  CssDocConfiguration,
  CssDocTagDefinition,
  type DocCommentBlock,
} from "@cssdoc/core/lite";

import {
  firstHeaderToken,
  LEGACY_REMARK_TAGS,
  RECORD_TAG_NAME_SET,
  forEachSourceDocComment,
  type SourceMigrationEdit,
  type SourceMigrationIssue,
} from "./source.ts";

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
function pre020Configuration(context?: CssDocConfiguration): CssDocConfiguration {
  const configuration = new CssDocConfiguration();
  if (context) configuration.addTagDefinitions(context.tagDefinitions);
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
/** Whether a legacy flag opens a record or belongs to record-local metadata. */
function pre020RecordTag(name: string, configuration: CssDocConfiguration): boolean {
  return (
    RECORD_TAG_NAME_SET.has(name) ||
    configuration.tryGetTagDefinition(name)?.syntaxKind === "record" ||
    name === "rule" ||
    name === "layout"
  );
}

/** Applies one legacy pre-0.20 block rewrite or issue. */
function inspectPre020Block(
  source: string,
  commentStart: number,
  block: DocCommentBlock,
  inRecord: boolean,
  conflictingFlags: ReadonlySet<string>,
  configuration: CssDocConfiguration,
  edits: SourceMigrationEdit[],
  issues: SourceMigrationIssue[],
): boolean {
  const header = block.text.split("\n", 1)[0].trimEnd();
  const token = firstHeaderToken(header);
  const name = token.slice(1).toLowerCase();
  const record = inRecord || pre020RecordTag(name, configuration);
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
export function inspectPre020Tags(
  source: string,
  context?: CssDocConfiguration,
): {
  edits: SourceMigrationEdit[];
  issues: SourceMigrationIssue[];
} {
  const edits: SourceMigrationEdit[] = [];
  const issues: SourceMigrationIssue[] = [];
  const configuration = pre020Configuration(context);
  try {
    forEachSourceDocComment(source, ({ start, raw }) => {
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
          configuration,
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
