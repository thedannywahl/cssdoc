import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

import { parse, printParseErrorCode } from "jsonc-parser";
import type { ParseError } from "jsonc-parser";

/* oxlint-disable node/no-process-env -- Reject ambient coverage overrides before invoking the native CLI. */
/** Ambient environment inspected for coverage overrides. */
const environment = process.env;
/* oxlint-enable node/no-process-env */
for (const name of ["FALLOW_COVERAGE", "FALLOW_COVERAGE_ROOT"]) {
  if (environment[name] !== undefined) {
    throw new Error(`Graph-only health checks require ${name} to be unset.`);
  }
}

/** Raw Fallow configuration file contents. */
const configText = readFileSync(resolve(".fallowrc.jsonc"), "utf8");
/** JSONC parser diagnostics collected while reading the configuration. */
const parseErrors: ParseError[] = [];
/** Parsed Fallow configuration, narrowed before property access. */
const config: unknown = parse(configText, parseErrors, { allowTrailingComma: true });
if (parseErrors.length > 0) {
  const details = parseErrors
    .map(({ error, offset }) => `${printParseErrorCode(error)} at offset ${offset}`)
    .join(", ");
  throw new Error(`Invalid .fallowrc.jsonc: ${details}`);
}
if (!isRecord(config)) throw new Error(".fallowrc.jsonc must contain an object.");
/** Optional Fallow health configuration. */
const { health } = config;
if (health !== undefined && health !== null && !isRecord(health)) {
  throw new Error(".fallowrc.jsonc health configuration must be an object.");
}
for (const name of ["coverage", "coverageRoot"]) {
  const value = isRecord(health) ? health[name] : undefined;
  if (value !== undefined && value !== null) {
    throw new Error(`Graph-only health checks require health.${name} to be unset.`);
  }
}

/**
 * Validate that a value is a non-array object.
 *
 * @param value - Value to inspect.
 * @returns Whether the value is a string-keyed object.
 */
function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

for (const file of ["coverage/coverage-final.json", ".nyc_output/coverage-final.json"]) {
  if (existsSync(resolve(file))) {
    throw new Error(
      `Graph-only health checks refuse auto-detected coverage at ${file}. ` +
        "Preserve the report elsewhere and run measured coverage explicitly during the coverage pilot.",
    );
  }
}
