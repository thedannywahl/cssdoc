/** Collects component-owned class usages using the selected runtime's index and scanner. */
export function collectClassUsages(
  index: {
    componentForClass: (name: string) => object | undefined;
    matcher: { usageKind: (token: string, base: string) => unknown };
  },
  sites: ReadonlyArray<{ tokens: ReadonlyArray<{ token: string }> }>,
): { bases: string[]; usages: Array<{ base: string; tokens: string[]; token: string }> } {
  const bases = new Set<string>();
  const usages: Array<{ base: string; tokens: string[]; token: string }> = [];
  for (const site of sites) {
    const tokens = site.tokens.map((token) => token.token);
    const base = tokens.find((token) => index.componentForClass(token));
    if (!base) continue;
    bases.add(base);
    for (const token of site.tokens) {
      if (index.matcher.usageKind(token.token, base) !== undefined) {
        usages.push({ base, tokens, token: token.token });
      }
    }
  }
  return { bases: [...bases], usages };
}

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
