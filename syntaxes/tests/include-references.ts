function addIncludeValue(
  key: string,
  value: unknown,
  references: Set<string>,
  pending: unknown[],
): void {
  if (key === "include" && typeof value === "string" && value.startsWith("#")) {
    references.add(value.slice(1));
  } else {
    pending.push(value);
  }
}

function isUnknownArray(value: unknown): value is unknown[] {
  return Array.isArray(value);
}

function visitIncludeNode(node: unknown, references: Set<string>, pending: unknown[]): void {
  if (isUnknownArray(node)) {
    pending.push(...node);
    return;
  }
  if (typeof node !== "object" || node === null) return;
  for (const [key, value] of Object.entries(node)) {
    addIncludeValue(key, value, references, pending);
  }
}

function includeReferences(...roots: unknown[]): Set<string> {
  const references = new Set<string>();
  const pending = [...roots];
  while (pending.length > 0) {
    visitIncludeNode(pending.pop(), references, pending);
  }
  return references;
}

export function missingIncludeReferences(
  roots: unknown[],
  repository: Record<string, unknown>,
): string[] {
  return [...includeReferences(...roots)].filter((reference) => !(reference in repository));
}
