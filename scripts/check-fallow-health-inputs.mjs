import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

import { parse, printParseErrorCode } from "jsonc-parser";

/* oxlint-disable node/no-process-env -- Reject ambient coverage overrides before invoking the native CLI. */
const environment = process.env;
/* oxlint-enable node/no-process-env */
for (const name of ["FALLOW_COVERAGE", "FALLOW_COVERAGE_ROOT"]) {
  if (environment[name] !== undefined) {
    throw new Error(`Graph-only health checks require ${name} to be unset.`);
  }
}

const configText = readFileSync(resolve(".fallowrc.jsonc"), "utf8");
const parseErrors = [];
const config = parse(configText, parseErrors, { allowTrailingComma: true });
if (parseErrors.length > 0) {
  const details = parseErrors
    .map(({ error, offset }) => `${printParseErrorCode(error)} at offset ${offset}`)
    .join(", ");
  throw new Error(`Invalid .fallowrc.jsonc: ${details}`);
}
for (const name of ["coverage", "coverageRoot"]) {
  const value = config.health?.[name];
  if (value !== undefined && value !== null) {
    throw new Error(`Graph-only health checks require health.${name} to be unset.`);
  }
}

for (const file of ["coverage/coverage-final.json", ".nyc_output/coverage-final.json"]) {
  if (existsSync(resolve(file))) {
    throw new Error(
      `Graph-only health checks refuse auto-detected coverage at ${file}. ` +
        "Preserve the report elsewhere and run measured coverage explicitly during the coverage pilot.",
    );
  }
}
