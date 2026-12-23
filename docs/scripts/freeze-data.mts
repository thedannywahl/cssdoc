import { globSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, isAbsolute, join, matchesGlob, relative, resolve, sep } from "node:path";
import { pathToFileURL } from "node:url";

import * as ts from "typescript/ast";
import {
  isArrayLiteralExpression,
  isCallExpression,
  isExportDeclaration,
  isImportDeclaration,
  isMetaProperty,
  isPropertyAccessExpression,
  isStringLiteral,
  isStringLiteralLikeNode,
} from "typescript/ast/is";
import { API } from "typescript/sync";
import type { MarkdownRenderer } from "vitepress";
import { parse as parseSfc } from "vue/compiler-sfc";

/** Rewrites a page while sharing frozen loader results across the snapshot. */
interface DataFreezer {
  freeze: (sourceFile: string, outputFile: string, content: string) => Promise<string>;
  freezeModule: (sourceFile: string, outputFile: string, content: string) => Promise<string>;
  dispose: () => void;
}

/** The parts of a VitePress data loader that the snapshot runs. */
interface Loader {
  load: (watchedFiles: string[]) => unknown;
  watch?: unknown;
  options?: unknown;
}

/** Validates the VitePress loader shape without assuming the imported module's type. */
function isLoader(value: unknown): value is Loader {
  return (
    value !== null &&
    typeof value === "object" &&
    "load" in value &&
    typeof value.load === "function"
  );
}

/** Normalizes `watch` like VitePress: one pattern or a list, resolved from the loader's directory. */
function watchPatterns(watch: unknown, base: string, loader: string): string[] {
  if (watch === undefined || watch === null || watch === "") return [];
  const patterns = typeof watch === "string" ? [watch] : watch;
  if (!Array.isArray(patterns) || !patterns.every((pattern) => typeof pattern === "string")) {
    throw new TypeError(`Invalid data loader watch patterns: ${loader}`);
  }
  return patterns.map((pattern) =>
    pattern.startsWith("!")
      ? `!${resolve(base, pattern.slice(1)).split(sep).join("/")}`
      : resolve(base, pattern).split(sep).join("/"),
  );
}

/**
 * Lists the files VitePress passes to `load`. VitePress globs with its bundled tinyglobby; Node's
 * glob matches the same way for the options VitePress sets: files only, no dotfiles, absolute paths,
 * `!` exclusions, and `node_modules` and `dist` ignored. Custom `globOptions` can't be reproduced.
 */
function watchedFiles(module: Loader, loader: string): string[] {
  if (
    module.options !== null &&
    typeof module.options === "object" &&
    "globOptions" in module.options
  ) {
    throw new Error(`Release snapshots don't support data loader globOptions: ${loader}`);
  }
  const patterns = watchPatterns(module.watch, dirname(loader), loader);
  const include = patterns.filter((pattern) => !pattern.startsWith("!"));
  const exclude = [
    "**/node_modules/**",
    "**/dist/**",
    ...patterns.filter((pattern) => pattern.startsWith("!")).map((pattern) => pattern.slice(1)),
  ];
  if (include.length === 0) return [];
  const files = globSync(include, { withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name).split(sep).join("/"))
    .filter((file) => !exclude.some((pattern) => matchesGlob(file, pattern)));
  return [...new Set(files)].toSorted();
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
  const module = imported.default;
  const json = JSON.stringify(await module.load(watchedFiles(module, loader)));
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

/** Aliases that resolve into the live workspace rather than the release tree. */
const LIVE_PREFIXES = ["@cssdoc/", "@/", "@theme/"];

/** Identifies imports that would bind a frozen page to live workspace sources. */
function isLiveImport(specifier: string, sourceFile: string, dataRoot: string): boolean {
  if (
    LIVE_PREFIXES.some((prefix) => specifier.startsWith(prefix)) ||
    specifier === "@theme" ||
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

/** Identifies Vite's `import.meta.glob` calls. */
function isGlobImport(node: ts.CallExpression): boolean {
  const callee = node.expression;
  return (
    isPropertyAccessExpression(callee) &&
    callee.name.text === "glob" &&
    isMetaProperty(callee.expression) &&
    callee.expression.keywordToken === ts.SyntaxKind.ImportKeyword
  );
}

/** Returns the patterns of an `import.meta.glob` call, or undefined when they aren't literal. */
function globPatterns(node: ts.CallExpression): string[] | undefined {
  const [argument] = node.arguments;
  if (argument !== undefined && isStringLiteralLikeNode(argument)) return [argument.text];
  if (argument === undefined || !isArrayLiteralExpression(argument)) return undefined;
  const patterns = argument.elements.filter(isStringLiteralLikeNode);
  return patterns.length === argument.elements.length
    ? patterns.map((pattern) => pattern.text)
    : undefined;
}

/** Rejects dynamic imports that snapshots cannot resolve or freeze. */
function rejectDynamicImport(
  node: ts.CallExpression,
  sourceFile: string,
  live: (specifier: string) => boolean,
): void {
  const [specifier] = node.arguments;
  if (specifier === undefined || !isStringLiteralLikeNode(specifier)) {
    throw new Error(`Unsupported non-literal dynamic import in ${sourceFile}`);
  }
  if (live(specifier.text)) throw new Error(`Unsupported live data import: ${specifier.text}`);
}

/** Rejects glob imports that snapshots cannot resolve or freeze. */
function rejectGlobImport(
  node: ts.CallExpression,
  sourceFile: string,
  live: (specifier: string) => boolean,
): void {
  const patterns = globPatterns(node);
  if (patterns === undefined) {
    throw new Error(`Unsupported non-literal import.meta.glob in ${sourceFile}`);
  }
  const pattern = patterns.find((entry) => live(entry.startsWith("!") ? entry.slice(1) : entry));
  if (pattern !== undefined) throw new Error(`Unsupported live glob import: ${pattern}`);
}

/** Rejects live loader references in import forms that the snapshot cannot rewrite. */
function rejectUnsupportedImports(
  parsed: ts.SourceFile,
  sourceFile: string,
  dataRoot: string,
): void {
  const live = (specifier: string): boolean => isLiveImport(specifier, sourceFile, dataRoot);
  const check = (node: ts.Node): void => {
    if (
      isExportDeclaration(node) &&
      node.moduleSpecifier &&
      isStringLiteral(node.moduleSpecifier) &&
      live(node.moduleSpecifier.text)
    ) {
      throw new Error(`Unsupported live data import: ${node.moduleSpecifier.text}`);
    }
    if (isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword) {
      rejectDynamicImport(node, sourceFile, live);
    }
    if (isCallExpression(node) && isGlobImport(node)) {
      rejectGlobImport(node, sourceFile, live);
    }
    node.forEachChild(check);
  };
  check(parsed);
}

/** Identifies loader imports and rejects other imports into the live workspace. */
function importLoader(
  statement: ts.Statement,
  sourceFile: string,
  dataRoot: string,
): { loader: string; specifier: ts.StringLiteral } | undefined {
  if (!isImportDeclaration(statement) || !isStringLiteral(statement.moduleSpecifier)) {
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

/** Replaces loader imports in a script without changing its other syntax or line count. */
async function freezeScript(
  api: API,
  script: string,
  sourceFile: string,
  outputFile: string,
  dataRoot: string,
  snapshotLoader: (loader: string) => Promise<string>,
): Promise<string> {
  const lease = api.createSourceFile(sourceFile, script, { scriptKind: ts.ScriptKind.TS });
  try {
    const parsed = lease.sourceFile;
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
  } finally {
    lease.dispose();
  }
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

/** Splits block content into lines, dropping the newline that ends the block. */
function blockLines(content: string): string[] {
  return (content.endsWith("\n") ? content.slice(0, -1) : content).split("\n");
}

/**
 * Finds the container prefix (blockquote markers, list indentation) that markdown-it stripped from
 * each line of an HTML block, so the frozen block stays inside its container.
 */
function containerPrefixes(source: string[], content: string[], sourceFile: string): string[] {
  if (source.length !== content.length) {
    throw new Error(`Cannot map a script block to its source in ${sourceFile}`);
  }
  return source.map((line, index) => {
    if (!line.endsWith(content[index])) {
      throw new Error(`Cannot map a script block to its source in ${sourceFile}`);
    }
    return line.slice(0, line.length - content[index].length);
  });
}

/** Freezes each referenced VitePress data loader once per release snapshot. */
export function createDataFreezer(
  markdown: MarkdownRenderer,
  docsRoot: string,
  outputRoot: string,
): DataFreezer {
  const dataRoot = join(docsRoot, ".vitepress/data");
  const api = new API({ cwd: process.cwd() });
  const cache = new Map<string, Promise<string>>();
  const snapshotLoader = (loader: string): Promise<string> => {
    const existing = cache.get(loader);
    if (existing !== undefined) return existing;
    const pending = writeLoader(loader, dataRoot, outputRoot);
    cache.set(loader, pending);
    return pending;
  };
  const freezeSource = (script: string, sourceFile: string, outputFile: string): Promise<string> =>
    freezeScript(api, script, sourceFile, outputFile, dataRoot, snapshotLoader);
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
        const from = map[0] + offset;
        const to = map[1] + offset;
        const original = blockLines(token.content);
        const prefixes = containerPrefixes(lines.slice(from, to), original, sourceFile);
        const script = token.content.slice(start + 1, end);
        const frozen = await freezeSource(script, sourceFile, outputFile);
        const block = blockLines(
          `${token.content.slice(0, start + 1)}${frozen}${token.content.slice(end)}`,
        );
        if (block.length !== original.length) {
          throw new Error(`Freezing changed the script block layout in ${sourceFile}`);
        }
        lines.splice(from, to - from, ...block.map((line, index) => prefixes[index] + line));
      }
      /* oxlint-enable eslint/no-await-in-loop */
      return lines.join("\n");
    },
    async freezeModule(sourceFile, outputFile, content) {
      if (!sourceFile.endsWith(".vue")) return freezeSource(content, sourceFile, outputFile);
      const { descriptor, errors } = parseSfc(content, { filename: sourceFile });
      if (errors.length > 0) throw new Error(`Cannot parse ${sourceFile}: ${String(errors[0])}`);
      const blocks = [descriptor.script, descriptor.scriptSetup]
        .filter((block) => block !== null)
        .toSorted((a, b) => b.loc.start.offset - a.loc.start.offset);
      let result = content;
      /* oxlint-disable eslint/no-await-in-loop -- Reverse-order edits keep earlier offsets valid. */
      for (const block of blocks) {
        if (block.src !== undefined) {
          throw new Error(`Release snapshots don't support external script sources: ${sourceFile}`);
        }
        const frozen = await freezeSource(block.content, sourceFile, outputFile);
        result = `${result.slice(0, block.loc.start.offset)}${frozen}${result.slice(block.loc.end.offset)}`;
      }
      /* oxlint-enable eslint/no-await-in-loop */
      return result;
    },
    dispose() {
      api.close();
    },
  };
}
