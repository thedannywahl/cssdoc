import { type } from "arktype";
import { parse, printParseErrorCode, type ParseError } from "jsonc-parser";

/** Persistent documentation release registry. */
const docsVersionsDefinition = {
  latest: "string",
  "next?": "string",
  versions: {
    "[string]": {
      release: "string",
      path: "string",
      label: "string",
      runtime: "string",
      "navigation?": "'legacy' | 'snapshot'",
      "examples?": "string",
      "npmTag?": "string",
      "vscode?": { version: "string", serverVersion: "string" },
    },
  },
} as const;

/** Shared validator for release tooling and browser metadata. */
const DocsVersions: type.instantiate<typeof docsVersionsDefinition> = type(docsVersionsDefinition);

/** Rejects malformed JSONC instead of accepting the parser's partial results. */
export function parseDocsVersions(source: string): typeof DocsVersions.infer {
  const errors: ParseError[] = [];
  const value: unknown = parse(source, errors, { allowTrailingComma: true });
  if (errors.length > 0) {
    const details = errors
      .map(({ error, offset }) => `${printParseErrorCode(error)} at offset ${offset}`)
      .join(", ");
    throw new SyntaxError(`Invalid versions.jsonc: ${details}`);
  }
  return DocsVersions.assert(value);
}
