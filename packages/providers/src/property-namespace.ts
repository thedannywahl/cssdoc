/**
 * Checks whether a decoded custom-property name sits in a configured namespace and has a nonempty
 * suffix. A namespace of `acme` matches `--acme-gap`, not `--acme` or `--acmeish-gap`.
 */
export function matchesPropertyNamespace(name: string, namespace: string): boolean {
  const prefix = `--${namespace}-`;
  return name.startsWith(prefix) && name.length > prefix.length;
}
