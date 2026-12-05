import type { Plugin } from "vite-plus";

/** VitePress's generated per-locale index modules; the unsuffixed module is the locale router. */
const indexPrefix = "/@localSearchIndex";
/** Build-only module namespace owned by this adapter. */
const partPrefix = "\0cssdoc-search-part/";
/** Bound individual source literals while retaining the complete serialized MiniSearch index. */
const partLength = 150_000;

/** Returns a stable, isolated bundle group for a generated search-data part. */
export function searchPartChunkName(id: string): string | undefined {
  return id.startsWith(partPrefix)
    ? `cssdoc-search-${id.slice(partPrefix.length).replaceAll(/[^a-z0-9-]/giu, "-")}`
    : undefined;
}

/**
 * Split VitePress's serialized index string without interpreting or filtering any MiniSearch data.
 *
 * Importing the wrapper loads every part and reconstructs the exact original string before the
 * search UI sees it. Static imports retain the existing per-locale lazy-loading boundary. Keeping
 * parts in explicit bundle groups prevents an optimizer from recombining the large string literal.
 */
export function splitLocalSearchIndex(): Plugin {
  const parts = new Map<string, string>();
  return {
    name: "cssdoc-local-search-parts",
    apply: "build",
    enforce: "post",
    resolveId(id) {
      return id.startsWith(partPrefix) ? id : undefined;
    },
    load(id) {
      const value = parts.get(id);
      return value === undefined ? undefined : `export default ${JSON.stringify(value)}`;
    },
    transform(code, id) {
      if (this.environment.name !== "client" || !id.startsWith(indexPrefix) || id === indexPrefix) {
        return undefined;
      }
      // VitePress emits a JSON string as the default export. Fail visibly if that contract changes;
      // never evaluate generated JavaScript or silently publish an incomplete search index.
      const prefix = "export default ";
      if (!code.startsWith(prefix)) throw new Error(`Unexpected search index module: ${id}`);
      const exported = code.slice(prefix.length).trim();
      const value: unknown = JSON.parse(exported.endsWith(";") ? exported.slice(0, -1) : exported);
      if (typeof value !== "string") throw new TypeError(`Expected serialized search index: ${id}`);
      if (value.length <= partLength) return undefined;
      const locale = encodeURIComponent(id.slice(indexPrefix.length));
      const imports: string[] = [];
      const names: string[] = [];
      for (let start = 0; start < value.length; start += partLength) {
        const name = `part${names.length}`;
        const moduleId = `${partPrefix}${locale}/${names.length}`;
        parts.set(moduleId, value.slice(start, start + partLength));
        imports.push(`import ${name} from ${JSON.stringify(moduleId)};`);
        names.push(name);
      }
      return {
        code: `${imports.join("\n")}\nexport default [${names.join(",")}].join("");`,
        map: null,
      };
    },
  };
}
