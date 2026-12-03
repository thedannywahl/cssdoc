/** Reuses small normalization results without retaining an unbounded set of authored values. */
export function cachedNormalization<T>(cache: Map<string, T>, key: string, compute: () => T): T {
  if (key.length > 2048) return compute();
  if (cache.has(key)) return cache.get(key)!;
  const result = compute();
  if (cache.size >= 512) {
    const oldest = cache.keys().next().value;
    if (oldest !== undefined) cache.delete(oldest);
  }
  cache.set(key, result);
  return result;
}
