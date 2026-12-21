import type { RuleSeverity, Severity } from "./types.ts";

/** Converts a rule severity to a host-neutral diagnostic severity. */
export function diagnosticSeverity(severity: RuleSeverity | ""): Severity {
  return severity === "error" ? "error" : "warning";
}
