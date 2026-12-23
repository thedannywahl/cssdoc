type ScopedText = { content: string; scopes: readonly string[] };

export function textInScope(parts: readonly ScopedText[], scope: string): string {
  return textInScopes(parts, [scope]);
}

export function textInScopes(parts: readonly ScopedText[], scopes: readonly string[]): string {
  return parts
    .filter((part) => scopes.every((scope) => part.scopes.includes(scope)))
    .map((part) => part.content)
    .join("");
}
