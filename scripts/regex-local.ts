/**
 * Discover local native capture contracts without importing consumer runtimes.
 *
 * @module
 */

import { globSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";

import { parseRegExpLiteral, visitRegExpAST } from "@eslint-community/regexpp";
import { parseSync, Visitor } from "oxc-parser";

const FILE_EXTENSION = /\.[^.]+$/u;

/** Collect named capture contracts from a source file's literal declarations. */
export function localCaptureNames(source: string, filename: string): Record<string, string[]> {
  const result: Record<string, string[]> = {};
  const parsed = parseSync(filename, source);
  if (parsed.errors.length > 0) {
    throw new Error(`${filename}: ${parsed.errors.map((error) => error.message).join("; ")}`);
  }
  new Visitor({
    VariableDeclarator(node) {
      if (node.id.type !== "Identifier") return;
      let expression = node.init;
      while (
        expression?.type === "TSAsExpression" ||
        expression?.type === "TSSatisfiesExpression" ||
        expression?.type === "ParenthesizedExpression"
      ) {
        expression = expression.expression;
      }
      if (expression?.type !== "Literal" || !("regex" in expression)) return;
      if (typeof expression.raw !== "string") {
        throw new TypeError(`${filename}: missing regex literal text`);
      }
      const ast = parseRegExpLiteral(expression.raw, { ecmaVersion: 2025 });
      const names = new Set<string>();
      visitRegExpAST(ast, {
        onCapturingGroupEnter(group) {
          if (group.name !== null) names.add(group.name);
        },
      });
      if (names.size === 0) return;
      const { name } = node.id;
      if (Object.hasOwn(result, name)) {
        throw new Error(`${filename}: duplicate local regex binding ${name}; use distinct names`);
      }
      result[name] = [...names].toSorted();
    },
  }).visit(parsed.program);
  return result;
}

/** Discover per-owner local capture maps, including untracked source files. */
export function localCaptureMaps(root: string): Map<string, Record<string, string[]>> {
  const maps = new Map<string, Record<string, string[]>>();
  const paths = globSync(
    [
      "{packages,emitters,generators,plugins,servers,syntaxes}/**/src/**/*.{ts,tsx,mts,cts}",
      "docs/.vitepress/**/*.{ts,tsx}",
      "scripts/*.{ts,mjs}",
    ],
    {
      cwd: root,
      exclude: [
        "**/node_modules/**",
        "**/dist/**",
        "**/generated/**",
        "**/*.test.*",
        "**/tests/**",
        "packages/regex/**",
      ],
    },
  )
    .map((path) => path.split(sep).join("/"))
    .toSorted();
  for (const path of paths) {
    const names = localCaptureNames(readFileSync(join(root, path), "utf8"), path);
    if (Object.keys(names).length === 0) continue;
    const sourceRoot = path.includes("/src/")
      ? path.slice(0, path.indexOf("/src/") + 4)
      : path.startsWith("docs/")
        ? "docs/.vitepress"
        : "scripts";
    const module = relative(sourceRoot, path).split(sep).join("/").replace(FILE_EXTENSION, "");
    const target = join(root, sourceRoot, "generated/regex-capture-names.ts");
    const map = maps.get(target) ?? {};
    for (const [name, captures] of Object.entries(names)) {
      const key = `${module}.${name}`;
      if (Object.hasOwn(map, key)) {
        throw new Error(`${path}: duplicate local regex key ${key}; use distinct module names`);
      }
      map[key] = captures;
    }
    maps.set(target, map);
  }

  return maps;
}

/** Locate only this generator's per-owner output paths. */
export function localCaptureTargets(root: string): string[] {
  return globSync(
    [
      "{packages,emitters,generators,plugins,servers,syntaxes}/**/src/generated/regex-capture-names.ts",
      "docs/.vitepress/generated/regex-capture-names.ts",
      "scripts/generated/regex-capture-names.ts",
    ],
    { cwd: root, exclude: ["**/node_modules/**", "**/dist/**"] },
  )
    .map((path) => join(root, path))
    .toSorted();
}
