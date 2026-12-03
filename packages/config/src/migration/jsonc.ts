import type { ErrorObject } from "ajv";
import {
  applyEdits,
  createScanner,
  findNodeAtLocation,
  modify,
  parseTree,
  printParseErrorCode,
  type Edit,
  type JSONPath,
  type ParseError,
} from "jsonc-parser";

import {
  isRecord,
  migrationIssue,
  type CssDocConfigMigrationIssue,
  type CssDocConfigMigrationRange,
} from "./report.ts";

/** Adds a parse or root-shape issue without changing the source. */
export function reportInvalidConfig(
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

/** Matches numeric segments in a JSON pointer. */
const INTEGER_PATH: RegExp = /^\d+$/u;
/** Returns a JSONC node's source range when it exists. */
export function sourceRange(
  source: string,
  path: JSONPath,
): CssDocConfigMigrationRange | undefined {
  const tree = parseTree(source);
  const node = tree ? findNodeAtLocation(tree, path) : undefined;
  return node ? { start: node.offset, end: node.offset + node.length } : undefined;
}

/** Returns the source range of an object's key rather than its value. */
export function sourceKeyRange(
  source: string,
  path: JSONPath,
): CssDocConfigMigrationRange | undefined {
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
export function setValue(source: string, path: JSONPath, value: unknown): string {
  const eol = source.includes("\r\n") ? "\r\n" : "\n";
  return applyEdits(
    source,
    modify(source, path, value, {
      formattingOptions: { insertSpaces: true, tabSize: 2, eol },
    }),
  );
}

/** Removes one JSONC value while preserving comments and surrounding formatting. */
export function removeValue(source: string, path: JSONPath): string {
  const withoutTrailingComma = removeTrailingCommaAfterLastProperty(source, path);
  const eol = source.includes("\r\n") ? "\r\n" : "\n";
  const edits = modify(withoutTrailingComma, path, undefined, {
    formattingOptions: { insertSpaces: true, tabSize: 2, eol },
  });
  const keyOffset = sourceKeyRange(withoutTrailingComma, path)?.start ?? 0;
  const lineStart =
    Math.max(
      withoutTrailingComma.lastIndexOf("\n", keyOffset - 1),
      withoutTrailingComma.lastIndexOf("\r", keyOffset - 1),
    ) + 1;
  let indentEnd = lineStart;
  while (withoutTrailingComma[indentEnd] === " " || withoutTrailingComma[indentEnd] === "\t") {
    indentEnd++;
  }
  const indent = withoutTrailingComma.slice(lineStart, indentEnd);
  return applyEdits(
    withoutTrailingComma,
    preserveEditedComments(withoutTrailingComma, edits, eol, indent),
  );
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
function preserveEditedComments(
  source: string,
  edits: Edit[],
  eol: string,
  indent: string,
): Edit[] {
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
    return {
      ...edit,
      content: `${edit.content}${eol}${indent}${lost.join(`${eol}${indent}`)}${eol}`,
    };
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
export function validationPath(error: ErrorObject): JSONPath {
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
