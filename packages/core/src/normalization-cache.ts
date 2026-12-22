/** Reuse normalization results with bounded retention of authored source strings.
 *
 * Oversized keys bypass the cache; insertion evicts the oldest key at the entry ceiling. This is
 * insertion-order eviction, not an LRU guarantee. Callers can raise capacity for selector-heavy
 * workloads. Cache hits must use has before get because an
 * undefined result can itself be a valid cached failure. Callers copy mutable results before
 * exposing them, so cached identities cannot be changed by a consumer. */
export function cachedNormalization<T>(
  cache: Map<string, T>,
  key: string,
  compute: () => T,
  capacity = 512,
): T {
  if (key.length > 2048) return compute();
  if (cache.has(key)) return cache.get(key)!;
  const result = compute();
  if (cache.size >= capacity) {
    const oldest = cache.keys().next().value;
    if (oldest !== undefined) cache.delete(oldest);
  }
  cache.set(key, result);
  return result;
}
