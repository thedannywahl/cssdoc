import type { Diagnostic } from "../types.ts";

/** Creates a diagnostic with warning severity. */
export const warn = (d: Omit<Diagnostic, "severity">): Diagnostic => ({
  ...d,
  severity: "warning",
});
