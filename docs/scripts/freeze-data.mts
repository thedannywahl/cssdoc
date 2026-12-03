import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { pathToFileURL } from "node:url";

import ts from "typescript";
import type { MarkdownRenderer } from "vitepress";

/** Rewrites a page while sharing frozen loader results across the snapshot. */
interface DataFreezer {
  freeze: (sourceFile: string, outputFile: string, content: string) => Promise<string>;
}

/** Validates the VitePress loader shape without assuming the imported module's type. */
function isLoader(value: unknown): value is { load: () => unknown } {
  return (
    value !== null &&
    typeof value === "object" &&
    "load" in value &&
    typeof value.load === "function"
  );
}

/** Runs a loader and writes its serializable result into the frozen tree. */
async function writeLoader(loader: string, dataRoot: string, outputRoot: string): Promise<string> {
  const imported: unknown = await import(pathToFileURL(loader).href);
  if (
    imported === null ||
    typeof imported !== "object" ||
    !("default" in imported) ||
    !isLoader(imported.default)
  ) {
    throw new TypeError(`Invalid VitePress data loader: ${loader}`);
  }
  const json = JSON.stringify(await imported.default.load());
  if (json === undefined) {
    throw new TypeError(`Data loader returned non-serializable data: ${loader}`);
  }
  const name = relative(dataRoot, loader).slice(0, -".data.ts".length);
  const target = join(outputRoot, "snapshot", `${name}.ts`);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, `export const data = ${json};\n`);
  return target;
}

/** Resolves a data import, leaving unrelated imports unchanged. */
function resolveLoader(
  specifier: string,
  sourceFile: string,
  dataRoot: string,
): string | undefined {
  if (!specifier.startsWith(".")) return undefined;
  const resolved = resolve(dirname(sourceFile), specifier);
  const loader = resolved.endsWith(".ts") ? resolved : `${resolved}.ts`;
  const fromData = relative(dataRoot, loader);
  if (fromData === ".." || fromData.startsWith(`..${sep}`) || isAbsolute(fromData)) {
    return undefined;
  }
  if (!loader.endsWith(".data.ts")) throw new Error(`Not a VitePress data loader: ${specifier}`);
  return loader;
}

/** Identifies imports that would bind a frozen page to live workspace sources. */
function isLiveImport(specifier: string, sourceFile: string, dataRoot: string): boolean {
  if (
    specifier.startsWith("@cssdoc/") ||
    specifier.startsWith("@/") ||
    specifier.includes(".vitepress/")
  ) {
    return true;
  }
  if (!specifier.startsWith(".")) return false;
  const authoringRoot = resolve(dataRoot, "../../next");
  const fromAuthoring = relative(authoringRoot, resolve(dirname(sourceFile), specifier));
  return (
    fromAuthoring === ".." || fromAuthoring.startsWith(`..${sep}`) || isAbsolute(fromAuthoring)
  );
}

/** Rejects live loader references in import forms that the snapshot cannot rewrite. */
function rejectUnsupportedImports(
  parsed: ts.SourceFile,
  sourceFile: string,
  dataRoot: string,
): void {
  const check = (node: ts.Node): void => {
    let specifier: ts.Expression | undefined;
    if (ts.isExportDeclaration(node)) specifier = node.moduleSpecifier;
    if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword) {
      specifier = node.arguments[0];
    }
    if (
      specifier &&
      ts.isStringLiteral(specifier) &&
      isLiveImport(specifier.text, sourceFile, dataRoot)
    ) {
      throw new Error(`Unsupported live data import: ${specifier.text}`);
    }
    ts.forEachChild(node, check);
  };
  check(parsed);
}

/** Identifies loader imports and rejects other imports into the live workspace. */
function importLoader(
  statement: ts.Statement,
  sourceFile: string,
  dataRoot: string,
): { loader: string; specifier: ts.StringLiteral } | undefined {
  if (!ts.isImportDeclaration(statement) || !ts.isStringLiteral(statement.moduleSpecifier)) {
    return undefined;
  }
  const specifier = statement.moduleSpecifier;
  const loader = resolveLoader(specifier.text, sourceFile, dataRoot);
  if (loader !== undefined) return { loader, specifier };
  if (isLiveImport(specifier.text, sourceFile, dataRoot)) {
    throw new Error(`Unresolved live import: ${specifier.text}`);
  }
  return undefined;
}

/** Replaces loader imports in a script without changing its other syntax. */
async function freezeScript(
  script: string,
  sourceFile: string,
  outputFile: string,
  dataRoot: string,
  snapshotLoader: (loader: string) => Promise<string>,
): Promise<string> {
  const parsed = ts.createSourceFile(
    sourceFile,
    script,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TS,
  );
  rejectUnsupportedImports(parsed, sourceFile, dataRoot);
  let result = script;
  /* oxlint-disable eslint/no-await-in-loop -- Reverse-order edits and loader execution stay deterministic. */
  for (const statement of [...parsed.statements].reverse()) {
    const match = importLoader(statement, sourceFile, dataRoot);
    if (match === undefined) continue;
    const target = await snapshotLoader(match.loader);
    let replacement = relative(dirname(outputFile), target).split(sep).join("/");
    if (!replacement.startsWith(".")) replacement = `./${replacement}`;
    replacement = replacement.slice(0, -".ts".length);
    const start = match.specifier.getStart(parsed) + 1;
    const end = match.specifier.end - 1;
    result = `${result.slice(0, start)}${replacement}${result.slice(end)}`;
  }
  /* oxlint-enable eslint/no-await-in-loop */
  return result;
}

/** Finds the source range of a Markdown script block. */
function scriptRange(
  token: { type: string; content: string; map: [number, number] | null },
  sourceFile: string,
): { map: [number, number]; start: number; end: number } | undefined {
  if (token.type !== "html_block" || !token.content.trimStart().startsWith("<script")) {
    return undefined;
  }
  if (!token.map) throw new Error(`Missing script location in ${sourceFile}`);
  const start = token.content.indexOf(">");
  const end = token.content.lastIndexOf("</script>");
  if (start === -1 || end === -1) throw new Error(`Unclosed script in ${sourceFile}`);
  return { map: token.map, start, end };
}

/** Freezes each referenced VitePress data loader once per release snapshot. */
export function createDataFreezer(
  markdown: MarkdownRenderer,
  docsRoot: string,
  outputRoot: string,
): DataFreezer {
  const dataRoot = join(docsRoot, ".vitepress/data");
  const cache = new Map<string, Promise<string>>();
  const snapshotLoader = (loader: string): Promise<string> => {
    const existing = cache.get(loader);
    if (existing !== undefined) return existing;
    const pending = writeLoader(loader, dataRoot, outputRoot);
    cache.set(loader, pending);
    return pending;
  };
  return {
    async freeze(sourceFile, outputFile, content) {
      const env: { path: string; content?: string } = { path: sourceFile };
      const tokens = markdown.parse(content, env);
      const parsed = env.content ?? content;
      if (!content.endsWith(parsed)) throw new Error(`Cannot map data imports in ${sourceFile}`);
      const offset = content.slice(0, content.length - parsed.length).split("\n").length - 1;
      const lines = content.split("\n");
      /* oxlint-disable eslint/no-await-in-loop -- Process script blocks in source order without invalidating offsets. */
      for (const token of tokens.reverse()) {
        const range = scriptRange(token, sourceFile);
        if (range === undefined) continue;
        const { start, end, map } = range;
        const script = token.content.slice(start + 1, end);
        const frozen = await freezeScript(script, sourceFile, outputFile, dataRoot, snapshotLoader);
        const block = `${token.content.slice(0, start + 1)}${frozen}${token.content.slice(end)}`;
        const blockLines = block.endsWith("\n")
          ? block.slice(0, -1).split("\n")
          : block.split("\n");
        lines.splice(map[0] + offset, map[1] - map[0], ...blockLines);
      }
      /* oxlint-enable eslint/no-await-in-loop */
      return lines.join("\n");
    },
  };
}
