/** Resolves the final assignment to each property, or none for malformed CSS. */
export function assignedValues(
  assignments: () => Array<{ name: string; value: string }>,
): Record<string, string> {
  let sites: Array<{ name: string; value: string }>;
  try {
    sites = assignments();
  } catch (error) {
    if (error instanceof Error && error.name === "CssSyntaxError") return {};
    throw error;
  }
  const result: Record<string, string> = {};
  for (const assignment of sites) result[assignment.name] = assignment.value.trim();
  return result;
}

/** Converts malformed CSS into a visible error without hiding provider results. */
export function safeModel<E, D>(
  parse: () => { entries: E[]; diagnostics: D[] },
): { entries: E[]; diagnostics: D[]; error: string | undefined } {
  try {
    return { ...parse(), error: undefined };
  } catch (error) {
    return {
      entries: [],
      diagnostics: [],
      error: error instanceof Error ? error.message : String(error),
    };
  }
}
