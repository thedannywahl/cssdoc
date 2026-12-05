import { spawnSync } from "node:child_process";
import { parseArgs } from "node:util";

const { values } = parseArgs({
  options: {
    base: { type: "string" },
    staged: { type: "boolean" },
    advisory: { type: "boolean" },
    "output-file": { type: "string" },
  },
});
if (values.staged && values.base) {
  throw new Error("A staged audit uses HEAD; don't supply --base.");
}
/** Fallow audit command and requested report options. */
const args = ["exec", "fallow", "audit", "--no-css", "--format", "json", "--quiet", "--no-cache"];
if (values.base) args.push("--base", values.base);
if (values.staged) args.push("--staged");
if (values["output-file"]) args.push("--output-file", values["output-file"]);
/** Result of running the Fallow audit. */
const result = spawnSync("vp", args, { stdio: "inherit" });
if (result.error) throw result.error;
if (result.status === null) throw new Error(`Fallow audit interrupted: ${String(result.signal)}`);
if (values.advisory && result.status === 1) {
  console.warn(
    "Fallow audit found new issues; this pilot is advisory. The full check remains required.",
  );
} else {
  process.exitCode = result.status;
}
