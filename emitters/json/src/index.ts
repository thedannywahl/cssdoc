/**
 * `@cssdoc/json` — emit the `@cssdoc/core` model as JSON: a whole-model file, optional per-record files
 * with a lightweight index, and the JSON Schema of the model (for validating/typing the output). The
 * TypeDoc `--json` analog.
 *
 * @module \@cssdoc/json
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

import {
  CSSDOC_MODEL_SCHEMA_VERSION,
  type CssDocConfiguration,
  type CssDocEntry,
  resolveEntryDestination,
} from "@cssdoc/core";
import { type ModelInput, resolveProjectModelInput } from "@cssdoc/embedded";
import {
  entriesForProject,
  projectPublicSnapshot,
  type PublicProseContext,
  type ReferenceLookup,
  type ResolvedProject,
} from "@cssdoc/index";
import {
  preflightOutputDestinations,
  readGeneratedPages,
  writeGeneratedPages,
} from "@cssdoc/index/output";

import { cssDocSchema } from "./schema.ts";

export { cssDocEntrySchema, cssDocSchema } from "./schema.ts";

export type { ModelInput } from "@cssdoc/embedded";

/** Tracks generated JSON pages for safe output cleanup. */
const PAGE_MANIFEST = ".cssdoc-json-pages.json";

/** Privacy options for JSON output. */
export interface JsonProjectionOptions {
  /** Include internal records. */
  includeInternal?: boolean;
  /** Include private authoring content without projecting links. */
  includePrivate?: boolean;
  /**
   * Provide a lookup for each prose field's original source. Without one, the supplied entries
   * form the complete workspace snapshot.
   */
  lookupFor?: (context: PublicProseContext) => ReferenceLookup;
  /** Active inline-tag vocabulary. */
  configuration?: CssDocConfiguration;
}

/** Filters or projects records according to the requested public/private output policy. */
function projectEntries(
  input: readonly CssDocEntry[] | ResolvedProject,
  options: JsonProjectionOptions,
): CssDocEntry[] {
  const project = "workspace" in input ? input : undefined;
  if (project && (options.lookupFor !== undefined || options.configuration !== undefined)) {
    throw new TypeError("Pass either a project or a separate lookup and configuration, not both.");
  }
  const entries = "workspace" in input ? entriesForProject(input) : input;
  return projectPublicSnapshot(entries, {
    ...options,
    lookupFor: project?.lookupFor ?? options.lookupFor,
    configuration: project?.configuration ?? options.configuration,
  }).filter((entry) => options.includeInternal || entry.visibility !== "internal");
}

/**
 * Serialize the model to pretty JSON, omitting internal records and private content by default.
 *
 * @param entries - Records or a resolved project to serialize.
 * @param options - Whether to include internal records or private content.
 * @returns A versioned model snapshot followed by a newline.
 * @throws If the project is incomplete or prose cannot be projected consistently.
 */
export function renderJson(
  entries: readonly CssDocEntry[] | ResolvedProject,
  options: JsonProjectionOptions = {},
): string {
  return `${JSON.stringify(
    { modelSchemaVersion: CSSDOC_MODEL_SCHEMA_VERSION, entries: projectEntries(entries, options) },
    null,
    2,
  )}\n`;
}

/** A lightweight index row for `index.json`. */
export interface JsonIndexRow {
  /** Record name. */
  name: string;
  /** Record kind. */
  kind: string;
  /** Base class selector. */
  className?: string;
  /** POSIX path to the record file relative to `index.json`. */
  path: string;
  /** Authored summary, when present. */
  summary?: string;
}

/** Options for {@link writeJson}. */
export interface WriteJsonOptions extends Omit<ModelInput, "css">, JsonProjectionOptions {
  /** One CSS source; omit when passing a project or entries. */
  css?: string;
  /** Resolved authoring project from `@cssdoc/config`. */
  project?: ResolvedProject;
  /** The output directory (created if missing). */
  outDir: string;
  /** Also write versioned files per record under `records/`, plus an `index.json` (default `false`). */
  perRecord?: boolean;
  /** Explicit portable output slugs keyed by record reference. */
  destinations?: Readonly<Record<string, string>>;
  /** Also write the model JSON Schema as `model.schema.json` (default `false`). */
  schema?: boolean;
}

/** What {@link writeJson} produced. */
export interface WriteJsonResult {
  /** Visible entries, sorted by name. */
  entries: CssDocEntry[];
  /** Path of the whole-model JSON file. */
  modelPath: string;
  /** Paths of individual record files, when requested. */
  recordPaths: string[];
  /** Path of the record index, when requested. */
  indexPath?: string;
  /** Path of the model schema, when requested. */
  schemaPath?: string;
}

/**
 * Write `model.json` and optionally per-record files, an index, and the schema. Records are sorted by
 * name and internal records are omitted unless explicitly included.
 *
 * @param options - Input, output directory, and optional output files.
 * @returns The selected records and paths written.
 * @throws If input/project validation, public projection, destination preflight, or CSS parsing fails,
 * or a filesystem operation fails. Embedded-source parsing failures propagate to the caller.
 */
export function writeJson(options: WriteJsonOptions): WriteJsonResult {
  const entries = projectEntries(resolveProjectModelInput(options), options).toSorted((a, b) =>
    a.name < b.name ? -1 : a.name > b.name ? 1 : 0,
  );
  preflightOutputDestinations(
    options.perRecord ? entries : [],
    options.outDir,
    "json",
    options.destinations,
    [
      "model.json",
      PAGE_MANIFEST,
      ...(options.perRecord ? ["index.json"] : []),
      ...(options.schema ? ["model.schema.json"] : []),
    ],
    options.perRecord ? "records" : "",
  );
  const previous = readGeneratedPages(
    options.outDir,
    PAGE_MANIFEST,
    "json",
    (path) =>
      path === "index.json" ||
      path === "model.schema.json" ||
      (path.startsWith("records/") && path.endsWith(".json")),
  );
  mkdirSync(options.outDir, { recursive: true });

  const modelPath = join(options.outDir, "model.json");
  writeFileSync(modelPath, renderJson(entries, { includeInternal: true, includePrivate: true }));

  const result: WriteJsonResult = { entries, modelPath, recordPaths: [] };

  if (options.perRecord) writeRecordFiles(entries, options, result);

  if (options.schema) {
    result.schemaPath = join(options.outDir, "model.schema.json");
    writeFileSync(result.schemaPath, `${JSON.stringify(cssDocSchema, null, 2)}\n`);
  }

  writeGeneratedPages(
    options.outDir,
    PAGE_MANIFEST,
    previous,
    [
      ...(options.perRecord
        ? entries.map(
            (entry) => `records/${resolveEntryDestination(entry, options.destinations)}.json`,
          )
        : []),
      ...(options.perRecord ? ["index.json"] : []),
      ...(options.schema ? ["model.schema.json"] : []),
    ],
    ["model.json", PAGE_MANIFEST],
  );
  return result;
}

/** Writes per-record files and their lightweight index. */
function writeRecordFiles(
  entries: readonly CssDocEntry[],
  options: WriteJsonOptions,
  result: WriteJsonResult,
): void {
  const recordsDir = join(options.outDir, "records");
  mkdirSync(recordsDir, { recursive: true });
  for (const entry of entries) {
    const path = join(recordsDir, `${resolveEntryDestination(entry, options.destinations)}.json`);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, renderJson([entry], { includeInternal: true, includePrivate: true }));
    result.recordPaths.push(path);
  }
  const index: JsonIndexRow[] = entries.map((e) => ({
    name: e.name,
    kind: e.kind,
    className: e.className,
    path: `records/${resolveEntryDestination(e, options.destinations)}.json`,
    summary: e.summary,
  }));
  result.indexPath = join(options.outDir, "index.json");
  writeFileSync(result.indexPath, `${JSON.stringify(index, null, 2)}\n`);
}
