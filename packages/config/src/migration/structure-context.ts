import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";

import { maskLeadingBom } from "@cssdoc/core/lite";
import { parse as parseJsonc, type ParseError } from "jsonc-parser";

import { readUtf8File as readMigrationInput } from "../read-utf8.ts";
import type { migrateConfigText } from "./config.ts";
import { isStructureIgnoreList, sha256 as hash, type CssDocConfigMigrationFile } from "./report.ts";

/** Text migration function used when reviewing inherited configuration. */
type MigrationTextTransform = typeof migrateConfigText;
/** Previously migrated layers keyed by a hash of their resolved path. */
export type LegacyOperationMap = Map<
  string,
  {
    afterSha256: string;
    operation: NonNullable<CssDocConfigMigrationFile["legacyStructureIgnore"]>;
  }
>;

/** Reads the effective legacy additive patterns from an extends graph. */
function inheritedStructureIgnore(
  root: string,
  path: string,
  source: string,
  legacyOperations: Readonly<LegacyOperationMap>,
  requireLegacyProvenance: boolean,
): NonNullable<CssDocConfigMigrationFile["structureIgnoreContext"]> {
  const seen = new Set<string>();
  const active = new Set<string>();
  const patterns = new Set<string>();
  const dependencies: Array<{ id: string; sha256: string }> = [];
  const read = (file: string, text: string, includeOwn: boolean): void => {
    if (active.has(file)) throw new Error(`Circular config extends at ${file}.`);
    if (seen.has(file)) return;
    active.add(file);
    const value = parseInheritedConfig(text, file);
    const requireFrom = createRequire(file);
    for (const ref of inheritedConfigRefs(value, file)) {
      const parent = ref.startsWith(".") ? resolve(dirname(file), ref) : requireFrom.resolve(ref);
      read(parent, readMigrationInput(parent), true);
    }
    if (includeOwn) {
      const id = hash(file);
      const digest = hash(text);
      dependencies.push({ id, sha256: digest });
      const previous = legacyOperations.get(id);
      const operation = previous?.afterSha256 === digest ? previous.operation : undefined;
      applyInheritedStructureIgnore(value, patterns, file, operation, requireLegacyProvenance);
    }
    active.delete(file);
    seen.add(file);
  };
  read(resolve(root, path), source, false);
  return { inherited: [...patterns], dependencies };
}

/** Parses one inherited config without accepting malformed input. */
export function parseInheritedConfig(text: string, file: string): object {
  const errors: ParseError[] = [];
  const value: unknown = parseJsonc(maskLeadingBom(text), errors, { allowTrailingComma: true });
  if (errors.length > 0 || typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new Error(`Cannot parse config ${file}.`);
  }
  return value;
}

/** Reads the ordered config references from one layer. */
export function inheritedConfigRefs(config: object, file: string): string[] {
  const refs: unknown = Reflect.get(config, "extends");
  if (refs === undefined) return [];
  if (!Array.isArray(refs) || !refs.every((ref: unknown) => typeof ref === "string")) {
    throw new Error(`Invalid extends in ${file}.`);
  }
  return refs;
}

/** Reads a structure-ignore value from an object-valued rule-options block. */
function inheritedRuleOption(options: unknown, file: string): unknown {
  if (options === undefined || options === null) return undefined;
  if (typeof options !== "object" || Array.isArray(options)) {
    throw new TypeError(`Invalid ruleOptions in ${file}.`);
  }
  return Reflect.get(options, "structureIgnore");
}

/** Validates the legacy list without coercing or dropping authored values. */
function inheritedPatternList(value: unknown, file: string): string[] {
  if (!isStructureIgnoreList(value)) {
    throw new Error(`Invalid structureIgnore in ${file}.`);
  }
  return value;
}

/** Applies one inherited layer's legacy or already-migrated list semantics. */
function applyInheritedStructureIgnore(
  config: object,
  patterns: Set<string>,
  file: string,
  operation?: CssDocConfigMigrationFile["legacyStructureIgnore"],
  requireLegacyProvenance = false,
): void {
  if (operation) {
    applyLegacyStructureOperation(patterns, operation);
    return;
  }
  const { legacy, migrated } = inheritedStructureSettings(config, file, requireLegacyProvenance);
  if (migrated !== undefined || legacy === null) patterns.clear();
  const list: unknown = migrated ?? legacy;
  if (list === null || list === undefined) return;
  for (const item of inheritedPatternList(list, file)) patterns.add(item);
}

/** Validates the legacy and migrated spelling of one inherited setting. */
function inheritedStructureSettings(
  config: object,
  file: string,
  requireLegacyProvenance: boolean,
) {
  const legacy: unknown = Reflect.get(config, "structureIgnore");
  const options: unknown = Reflect.get(config, "ruleOptions");
  const migrated = inheritedRuleOption(options, file);
  if (migrated !== undefined && requireLegacyProvenance) {
    throw new Error(`Missing legacy structureIgnore provenance for ${file}.`);
  }
  if (legacy !== undefined && migrated !== undefined) {
    throw new Error(`Conflicting structureIgnore settings in ${file}.`);
  }
  return { legacy, migrated };
}

/** Replays an inherited layer's original additive setting after it has been migrated. */
function applyLegacyStructureOperation(
  patterns: Set<string>,
  operation: NonNullable<CssDocConfigMigrationFile["legacyStructureIgnore"]>,
): void {
  if (operation.kind === "reset") patterns.clear();
  if (operation.kind === "add") {
    for (const pattern of operation.patterns) patterns.add(pattern);
  }
}

/** Ensures inherited files still match their snapshot or their own planned journal writes. */
function matchesDependencySnapshot(
  snapshot: NonNullable<CssDocConfigMigrationFile["structureIgnoreContext"]>,
  current: NonNullable<CssDocConfigMigrationFile["structureIgnoreContext"]>,
  states: ReadonlyMap<string, readonly string[]> | undefined,
): boolean {
  const actual = new Map(current.dependencies.map(({ id, sha256 }) => [id, sha256]));
  if (actual.size !== snapshot.dependencies.length) return false;
  return snapshot.dependencies.every(({ id, sha256 }) => {
    const observed = actual.get(id);
    if (observed === sha256) return true;
    const permitted = states?.get(id);
    return (
      observed !== undefined &&
      permitted !== undefined &&
      permitted.includes(sha256) &&
      permitted.includes(observed)
    );
  });
}

/** Resolves or rejects the saved inheritance snapshot for one config migration. */
export function migrationStructureContext(
  root: string,
  source: string,
  options: Parameters<MigrationTextTransform>[1],
  legacyOperations: Readonly<LegacyOperationMap>,
): {
  context?: CssDocConfigMigrationFile["structureIgnoreContext"];
  contextError?: string;
} {
  try {
    const current = inheritedStructureIgnore(
      root,
      options.path,
      source,
      legacyOperations,
      options.previousFile?.structureIgnoreContext === undefined,
    );
    const snapshot = options.previousFile?.structureIgnoreContext;
    if (snapshot && !matchesDependencySnapshot(snapshot, current, options.dependencyStates)) {
      return { contextError: "An inherited config changed since the migration was planned." };
    }
    return { context: snapshot ?? current };
  } catch (error) {
    return { contextError: error instanceof Error ? error.message : String(error) };
  }
}

/** Retains the inherited-policy snapshot in the journal and report. */
export function attachStructureContext(
  result: ReturnType<MigrationTextTransform>,
  context: CssDocConfigMigrationFile["structureIgnoreContext"],
): ReturnType<MigrationTextTransform> {
  if (!context?.dependencies.length) return result;
  return {
    ...result,
    report: {
      ...result.report,
      files: result.report.files.map((file) => ({ ...file, structureIgnoreContext: context })),
    },
  };
}

/** Captures the authored additive operation before its config is rewritten. */
export function legacyStructureOperation(
  source: string,
  previous: CssDocConfigMigrationFile | undefined,
): CssDocConfigMigrationFile["legacyStructureIgnore"] {
  if (previous?.legacyStructureIgnore) return previous.legacyStructureIgnore;
  const config = parseLegacyOperationConfig(source);
  if (!config) return undefined;
  return legacyOperationFromConfig(config);
}

/** Parses a config for operation tracking without interfering with migration diagnostics. */
function parseLegacyOperationConfig(source: string): object | undefined {
  const errors: ParseError[] = [];
  const config: unknown = parseJsonc(maskLeadingBom(source), errors, { allowTrailingComma: true });
  if (errors.length > 0 || typeof config !== "object" || config === null || Array.isArray(config)) {
    return undefined;
  }
  return config;
}

/** Reads the operation authored by one legacy config layer. */
function legacyOperationFromConfig(
  config: object,
): CssDocConfigMigrationFile["legacyStructureIgnore"] {
  const legacy: unknown = Reflect.get(config, "structureIgnore");
  if (legacy === null) return { kind: "reset" };
  if (isStructureIgnoreList(legacy)) return { kind: "add", patterns: legacy };
  if (Object.hasOwn(config, "structureIgnore")) return undefined;
  const ruleOptions: unknown = Reflect.get(config, "ruleOptions");
  if (
    ruleOptions !== undefined &&
    (typeof ruleOptions !== "object" || ruleOptions === null || Array.isArray(ruleOptions))
  ) {
    return undefined;
  }
  if (ruleOptions !== undefined && inheritedRuleOption(ruleOptions, "config") !== undefined) {
    return undefined;
  }
  return legacyOperationRuleOptions(config);
}

/** Resolves legacy structure-ignore state from rule option inheritance. */
function legacyOperationRuleOptions(
  config: object,
): CssDocConfigMigrationFile["legacyStructureIgnore"] {
  const refs: unknown = Reflect.get(config, "extends");
  return Array.isArray(refs) && refs.length > 0 ? { kind: "none" } : undefined;
}

/** Records original operations only against the exact migrated content they describe. */
export function rememberLegacyOperations(
  root: string,
  files: readonly CssDocConfigMigrationFile[],
  operations: LegacyOperationMap,
): void {
  for (const file of files) {
    if (!file.legacyStructureIgnore) continue;
    operations.set(hash(resolve(root, file.path)), {
      afterSha256: file.afterSha256,
      operation: file.legacyStructureIgnore,
    });
  }
}
