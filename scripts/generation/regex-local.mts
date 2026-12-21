/**
 * Discover local native capture contracts without importing consumer runtimes.
 *
 * @module
 */

import { globSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";

import { parseRegExpLiteral, visitRegExpAST, type AST } from "@eslint-community/regexpp";
import { parseSync, Visitor, type TSAsExpression, type VariableDeclarator } from "oxc-parser";

/** Matches the final filename extension. */
const FILE_EXTENSION = /\.[^.]+$/u;

/** Captures the type annotation node of a TypeScript assertion. */
type CaptureType = TSAsExpression["typeAnnotation"];
/** Describes shared regex registry entries used to validate native literals. */
type Registry = Readonly<Record<string, { regex?: RegExp }>>;
/** Maps a local import binding to its imported name and module source. */
type TypeImport = { name: string; source: string };
/** Narrows parsed import declarations for import-specifier traversal. */
type ParsedImportDeclaration = Extract<
  ReturnType<typeof parseSync>["program"]["body"][number],
  { type: "ImportDeclaration" }
>;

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

/** Removes enclosing expressions while collecting TypeScript assertion types. */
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

/** Configures capture discovery for local or shared registry declarations. */
type CaptureOptions = { module?: string; shared?: boolean; registry?: Registry; target?: string };

/** Collects type-only imports needed to resolve capture-contract assertions. */
function collectTypeImports(
  parsed: ReturnType<typeof parseSync>,
  imports: Map<string, TypeImport>,
): void {
  for (const statement of parsed.program.body) {
    if (statement.type !== "ImportDeclaration") continue;
    for (const specifier of statement.specifiers) {
      collectTypeImportSpecifier(specifier, statement.source.value, imports);
    }
  }
}

/** Records a type import specifier under its local binding name. */
function collectTypeImportSpecifier(
  specifier: ParsedImportDeclaration["specifiers"][number],
  source: string,
  imports: Map<string, TypeImport>,
): void {
  if (specifier.type === "ImportNamespaceSpecifier") {
    imports.set(specifier.local.name, { name: "*", source });
    return;
  }
  if (specifier.type !== "ImportSpecifier") return;
  const name =
    specifier.imported.type === "Identifier" ? specifier.imported.name : specifier.imported.value;
  imports.set(specifier.local.name, { name, source });
}

/** Discovers capture names and validates generated contracts in one source file. */
class CaptureSource {
  private readonly result: Record<string, string[]> = {};
  private readonly imports = new Map<string, TypeImport>();
  private readonly parsed: ReturnType<typeof parseSync>;
  private readonly filename: string;
  private readonly options: CaptureOptions;
  private readonly keyPrefix: string;

  constructor(source: string, filename: string, options: CaptureOptions) {
    this.filename = filename;
    this.options = options;
    this.keyPrefix = options.shared
      ? ""
      : `${options.module ?? filename.replace(FILE_EXTENSION, "")}.`;
    this.parsed = parseSync(filename, source);
    if (this.parsed.errors.length > 0) {
      throw new Error(
        `${this.filename}: ${this.parsed.errors.map((error) => error.message).join("; ")}`,
      );
    }
    collectTypeImports(this.parsed, this.imports);
  }
  private reference(type: CaptureType): TypeImport | undefined {
    if (type.type === "TSImportType" && type.qualifier?.type === "Identifier") {
      return { name: type.qualifier.name, source: type.source.value };
    }
    if (type.type !== "TSTypeReference") return undefined;
    return this.typeReference(type.typeName);
  }

  /** Resolves direct imports and namespace-qualified type names. */
  private typeReference(
    name: Extract<CaptureType, { type: "TSTypeReference" }>["typeName"],
  ): TypeImport | undefined {
    if (name.type === "Identifier") return this.imports.get(name.name);
    if (name.type !== "TSQualifiedName" || name.left.type !== "Identifier") return undefined;
    const namespace = this.imports.get(name.left.name);
    return namespace?.name === "*"
      ? { name: name.right.name, source: namespace.source }
      : undefined;
  }

  private contracts(type: CaptureType): CaptureType[] {
    if (type.type === "TSParenthesizedType") return this.contracts(type.typeAnnotation);
    if (type.type === "TSIntersectionType" || type.type === "TSUnionType") {
      return type.types.flatMap((member) => this.contracts(member));
    }
    return this.reference(type)?.name === "NamedRegExp" ? [type] : [];
  }

  private typeArgument(type: CaptureType): CaptureType | undefined {
    if (type.type !== "TSTypeReference" && type.type !== "TSImportType") return undefined;
    return type.typeArguments?.params[0];
  }

  private captureMapAndKey(type: CaptureType): { map?: TypeImport; key?: unknown } {
    if (type.type !== "TSIndexedAccessType") return {};
    const { indexType } = type;
    const key =
      indexType.type === "TSLiteralType" && indexType.literal.type === "Literal"
        ? indexType.literal.value
        : undefined;
    return { map: this.reference(type.objectType), key };
  }

  private assertionUsesExpectedKey(type: CaptureType, expected: string): boolean {
    const argument = this.typeArgument(type);
    const { map, key } = argument ? this.captureMapAndKey(argument) : {};
    const generated = this.options.shared
      ? "generated/capture-names.ts"
      : "generated/regex-capture-names.ts";
    const targetMatches =
      this.options.target === undefined ||
      (map !== undefined &&
        resolve(dirname(this.filename), map.source) === resolve(this.options.target));
    return (
      map?.name === "CaptureNames" &&
      map.source.endsWith(generated) &&
      key === expected &&
      targetMatches
    );
  }

  private validateAssertion(type: CaptureType, expected: string): void {
    if (this.reference(type)?.name !== "NamedRegExp") return;
    if (!this.assertionUsesExpectedKey(type, expected)) {
      const { map, key } = this.captureMapAndKey(this.typeArgument(type) ?? type);
      throw new Error(
        `${this.filename}: capture assertion must use its own generated key ${JSON.stringify(expected)}; actual key ${JSON.stringify(key)}; map ${JSON.stringify(map?.source)}`,
      );
    }
  }

  private commentAssertions(node: VariableDeclarator, expressionStart: number): CaptureType[] {
    const assertions: CaptureType[] = [];
    for (const comment of this.parsed.comments) {
      if (comment.start < node.start || comment.end > expressionStart) continue;
      const start = comment.value.indexOf("@type {");
      if (start === -1) continue;
      const end = comment.value.lastIndexOf("}");
      const annotation = parseSync(
        "capture-assertion.ts",
        `type CaptureAssertion = ${comment.value.slice(start + "@type {".length, end)};`,
      );
      if (annotation.errors.length > 0) {
        throw new Error(`${this.filename}: invalid JSDoc capture assertion`);
      }
      const declaration = annotation.program.body[0];
      if (declaration?.type === "TSTypeAliasDeclaration") {
        assertions.push(declaration.typeAnnotation);
      }
    }
    return assertions;
  }

  private validateRegistry(
    name: string,
    regex: { pattern: string; flags: string },
    hasContract: boolean,
  ): void {
    if (!this.options.registry || !hasContract) return;
    const registered = this.options.registry[name]?.regex;
    if (
      !registered ||
      registered.source !== regex.pattern ||
      registered.flags !== regex.flags.split("").toSorted().join("")
    ) {
      throw new Error(`${this.filename}: ${name} does not match its shared registry entry`);
    }
  }
  private capture(node: VariableDeclarator): void {
    if (node.id.type !== "Identifier") return;
    const { name } = node.id;
    const expected = `${this.keyPrefix}${name}`;
    const { expression, assertions } = unwrapAssertions(node.init);
    if (expression?.type !== "Literal" || !("regex" in expression)) return;
    if (typeof expression.raw !== "string") {
      throw new TypeError(`${this.filename}: missing regex literal text`);
    }
    assertions.push(...this.commentAssertions(node, expression.start));
    const captureContracts = assertions.flatMap((assertion) => this.contracts(assertion));
    for (const assertion of captureContracts) this.validateAssertion(assertion, expected);
    this.validateRegistry(name, expression.regex, captureContracts.length > 0);
    const ast = parseRegExpLiteral(expression.raw, { ecmaVersion: 2025 });
    const names = namedCaptureNames(ast);
    if (names.length === 0) return;
    if (Object.hasOwn(this.result, name)) {
      throw new Error(
        `${this.filename}: duplicate local regex binding ${name}; use distinct names`,
      );
    }
    this.result[name] = names;
  }
  collect(): Record<string, string[]> {
    new Visitor({ VariableDeclarator: (node) => this.capture(node) }).visit(this.parsed.program);
    return this.result;
  }
}

/** Collect named capture contracts from a source file's literal declarations. */
export function localCaptureNames(
  source: string,
  filename: string,
  options: CaptureOptions = {},
): Record<string, string[]> {
  return new CaptureSource(source, filename, options).collect();
}

/** Lists source files eligible for local capture-contract discovery. */
function localSourcePaths(root: string): string[] {
  return globSync(
    [
      "{packages,emitters,generators,plugins,servers,syntaxes}/**/src/**/*.{ts,tsx,mts,cts}",
      "docs/.vitepress/**/*.{ts,tsx}",
      "scripts/**/*.{ts,mts,mjs}",
    ],
    {
      cwd: root,
      exclude: [
        "**/node_modules/**",
        "**/dist/**",
        "**/generated/**",
        "**/*.test.*",
        "**/tests/**",
        "**/fixtures/**",
        "**/*.d.ts",
        "**/*.d.mts",
        "packages/regex/**",
      ],
    },
  )
    .map((path) => path.split(sep).join("/"))
    .toSorted();
}

/** Finds the owning source root for a repository-relative path. */
function localSourceRoot(path: string): string {
  const sourceIndex = path.indexOf("/src/");
  if (sourceIndex !== -1) return path.slice(0, sourceIndex + 4);
  return path.startsWith("docs/") ? "docs/.vitepress" : "scripts";
}

/** Computes a file's generated capture-map module key and output path. */
function localCaptureOwner(root: string, path: string): { module: string; target: string } {
  const sourceRoot = localSourceRoot(path);
  const module = relative(sourceRoot, path).split(sep).join("/").replace(FILE_EXTENSION, "");
  const target = join(root, sourceRoot, "generated/regex-capture-names.ts");
  return { module, target };
}

/** Adds one source file's captures to its owner map, rejecting duplicate keys. */
function mergeLocalCaptures(
  map: Record<string, string[]>,
  path: string,
  module: string,
  names: Record<string, string[]>,
): void {
  for (const [name, captures] of Object.entries(names)) {
    const key = `${module}.${name}`;
    if (Object.hasOwn(map, key)) {
      throw new Error(`${path}: duplicate local regex key ${key}; use distinct module names`);
    }
    map[key] = captures;
  }
}

/** Discover per-owner local capture maps, including untracked source files. */
export function localCaptureMaps(root: string): Map<string, Record<string, string[]>> {
  const maps = new Map<string, Record<string, string[]>>();
  for (const path of localSourcePaths(root)) {
    const { module, target } = localCaptureOwner(root, path);
    const names = localCaptureNames(readFileSync(join(root, path), "utf8"), join(root, path), {
      module,
      target,
    });
    if (Object.keys(names).length === 0) continue;
    const map = maps.get(target) ?? {};
    mergeLocalCaptures(map, path, module, names);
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
