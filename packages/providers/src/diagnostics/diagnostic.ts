import type { Diagnostic } from "../types.ts";

/** Constructs one grammar diagnostic with the index's authored source location. */
export function grammarDiagnostic(
  rule: string,
  message: string,
  recordName: string,
  span: Diagnostic["span"],
  tag?: string,
): Diagnostic {
  return { aspect: "grammar", rule, message, record: recordName, tag, span, severity: "warning" };
}
