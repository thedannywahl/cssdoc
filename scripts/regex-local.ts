/**
 * Discover local native capture contracts without importing consumer runtimes.
 *
 * @module
 */

import { globSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";

import { parseRegExpLiteral, visitRegExpAST, type AST } from "@eslint-community/regexpp";
import { parseSync, Visitor, type TSAsExpression, type VariableDeclarator } from "oxc-parser";

const FILE_EXTENSION = /\.[^.]+$/u;

type CaptureType = TSAsExpression["typeAnnotation"];
type Registry = Readonly<Record<string, { regex?: RegExp }>>;

/** Collect deterministic capture names from an already parsed native pattern. */
export function namedCaptureNames(ast: AST.RegExpLiteral): string[] {
  const names = new Set<string>();
  visitRegExpAST(ast, {
    onCapturingGroupEnter(group) {
      if (group.name !== null) names.add(group.name);
    },
  });
  return [...names].toSorted();
}

function unwrapAssertions(initializer: VariableDeclarator["init"]) {
  const assertions: CaptureType[] = [];
  let expression = initializer;
  while (
    expression?.type === "TSAsExpression" ||
    expression?.type === "TSSatisfiesExpression" ||
    expression?.type === "ParenthesizedExpression"
  ) {
    if (expression.type === "TSAsExpression" || expression.type === "TSSatisfiesExpression") {
      assertions.push(expression.typeAnnotation);
    }
    expression = expression.expression;
  }
  return { expression, assertions };
}

/** Collect named capture contracts from a source file's literal declarations. */
export function localCaptureNames(
  source: string,
  filename: string,
  options: { module?: string; shared?: boolean; registry?: Registry; target?: string } = {},
): Record<string, string[]> {
  const result: Record<string, string[]> = {};
  const parsed = parseSync(filename, source);
  if (parsed.errors.length > 0) {
    throw new Error(`${filename}: ${parsed.errors.map((error) => error.message).join("; ")}`);
  }
  const imports = new Map<string, { name: string; source: string }>();
  for (const statement of parsed.program.body) {
    if (statement.type !== "ImportDeclaration") continue;
    for (const specifier of statement.specifiers) {
      if (specifier.type === "ImportNamespaceSpecifier") {
        imports.set(specifier.local.name, { name: "*", source: statement.source.value });
        continue;
      }
      if (specifier.type !== "ImportSpecifier") continue;
      const name =
        specifier.imported.type === "Identifier"
          ? specifier.imported.name
          : specifier.imported.value;
      imports.set(specifier.local.name, { name, source: statement.source.value });
    }
  }
  const reference = (type: CaptureType): { name: string; source: string } | undefined => {
    if (type.type === "TSTypeReference" && type.typeName.type === "Identifier") {
      return imports.get(type.typeName.name);
    }
    if (
      type.type === "TSTypeReference" &&
      type.typeName.type === "TSQualifiedName" &&
      type.typeName.left.type === "Identifier"
    ) {
      const namespace = imports.get(type.typeName.left.name);
      if (namespace?.name === "*") {
        return { name: type.typeName.right.name, source: namespace.source };
      }
    }
    if (type.type === "TSImportType" && type.qualifier?.type === "Identifier") {
      return { name: type.qualifier.name, source: type.source.value };
    }
    return undefined;
  };
  const contracts = (type: CaptureType): CaptureType[] => {
    if (type.type === "TSParenthesizedType") return contracts(type.typeAnnotation);
    if (type.type === "TSIntersectionType" || type.type === "TSUnionType") {
      return type.types.flatMap((member) => contracts(member));
    }
    return reference(type)?.name === "NamedRegExp" ? [type] : [];
  };
  const validateAssertion = (type: CaptureType, expected: string): void => {
    if (reference(type)?.name !== "NamedRegExp") return;
    const argument =
      type.type === "TSTypeReference" || type.type === "TSImportType"
        ? type.typeArguments?.params[0]
        : undefined;
    const map =
      argument?.type === "TSIndexedAccessType" ? reference(argument.objectType) : undefined;
    const key =
      argument?.type === "TSIndexedAccessType" &&
      argument.indexType.type === "TSLiteralType" &&
      argument.indexType.literal.type === "Literal"
        ? argument.indexType.literal.value
        : undefined;
    const generated = options.shared
      ? "generated/capture-names.ts"
      : "generated/regex-capture-names.ts";
    if (
      map?.name !== "CaptureNames" ||
      !map.source.endsWith(generated) ||
      key !== expected ||
      (options.target !== undefined &&
        resolve(dirname(filename), map.source) !== resolve(options.target))
    ) {
      throw new Error(
        `${filename}: capture assertion must use its own generated key ${JSON.stringify(expected)}; actual key ${JSON.stringify(key)}; map ${JSON.stringify(map?.source)}`,
      );
    }
  };
  const commentAssertions = (node: VariableDeclarator, expressionStart: number): CaptureType[] => {
    const assertions: CaptureType[] = [];
    for (const comment of parsed.comments) {
      if (comment.start < node.start || comment.end > expressionStart) continue;
      const start = comment.value.indexOf("@type {");
      if (start === -1) continue;
      const end = comment.value.lastIndexOf("}");
      const annotation = parseSync(
        "capture-assertion.ts",
        `type CaptureAssertion = ${comment.value.slice(start + "@type {".length, end)};`,
      );
      if (annotation.errors.length > 0) {
        throw new Error(`${filename}: invalid JSDoc capture assertion`);
      }
      const declaration = annotation.program.body[0];
      if (declaration?.type === "TSTypeAliasDeclaration") {
        assertions.push(declaration.typeAnnotation);
      }
    }
    return assertions;
  };
  const validateRegistry = (
    name: string,
    regex: { pattern: string; flags: string },
    hasContract: boolean,
  ): void => {
    if (!options.registry || !hasContract) return;
    const registered = options.registry[name]?.regex;
    if (
      !registered ||
      registered.source !== regex.pattern ||
      registered.flags !== regex.flags.split("").toSorted().join("")
    ) {
      throw new Error(`${filename}: ${name} does not match its shared registry entry`);
    }
  };
  new Visitor({
    VariableDeclarator(node) {
      if (node.id.type !== "Identifier") return;
      const { name } = node.id;
      const expected = options.shared
        ? name
        : `${options.module ?? filename.replace(FILE_EXTENSION, "")}.${name}`;
      const { expression, assertions } = unwrapAssertions(node.init);
      if (expression?.type !== "Literal" || !("regex" in expression)) return;
      if (typeof expression.raw !== "string") {
        throw new TypeError(`${filename}: missing regex literal text`);
      }
      assertions.push(...commentAssertions(node, expression.start));
      const captureContracts = assertions.flatMap((assertion) => contracts(assertion));
      for (const assertion of captureContracts) validateAssertion(assertion, expected);
      validateRegistry(name, expression.regex, captureContracts.length > 0);
      const ast = parseRegExpLiteral(expression.raw, { ecmaVersion: 2025 });
      const names = namedCaptureNames(ast);
      if (names.length === 0) return;
      if (Object.hasOwn(result, name)) {
        throw new Error(`${filename}: duplicate local regex binding ${name}; use distinct names`);
      }
      result[name] = names;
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
    const sourceRoot = path.includes("/src/")
      ? path.slice(0, path.indexOf("/src/") + 4)
      : path.startsWith("docs/")
        ? "docs/.vitepress"
        : "scripts";
    const module = relative(sourceRoot, path).split(sep).join("/").replace(FILE_EXTENSION, "");
    const target = join(root, sourceRoot, "generated/regex-capture-names.ts");
    const names = localCaptureNames(readFileSync(join(root, path), "utf8"), join(root, path), {
      module,
      target,
    });
    if (Object.keys(names).length === 0) continue;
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

/** Check asserted shared literals against their own keys and source-registry entries. */
export function validateSharedCaptureAssertions(root: string, registry: Registry): void {
  for (const path of globSync("packages/regex/src/definitions/tier-*.ts", { cwd: root })) {
    localCaptureNames(readFileSync(join(root, path), "utf8"), join(root, path), {
      shared: true,
      registry,
      target: join(root, "packages/regex/src/generated/capture-names.ts"),
    });
  }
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
