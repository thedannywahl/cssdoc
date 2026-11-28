import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

for (const name of ["FALLOW_COVERAGE", "FALLOW_COVERAGE_ROOT"]) {
  if (process.env[name] !== undefined) {
    throw new Error(`Graph-only health checks require ${name} to be unset.`);
  }
}

const config = JSON.parse(readFileSync(resolve(".fallowrc.json"), "utf8"));
for (const name of ["coverage", "coverageRoot"]) {
  if (config.health?.[name] != null) {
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
