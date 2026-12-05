import { expect, test } from "vite-plus/test";

import { assertDocsChunkBudget } from "../../../.vitepress/plugins/bundle-budget/index.ts";
import {
  searchPartChunkName,
  splitLocalSearchIndex,
} from "../../../.vitepress/plugins/local-search/index.ts";

// Execute the adapter hooks through their callable forms without starting a full site build.
function hooks() {
  const { transform, load, resolveId } = splitLocalSearchIndex();
  if (
    typeof transform !== "function" ||
    typeof load !== "function" ||
    typeof resolveId !== "function"
  ) {
    throw new TypeError("Expected callable search hooks");
  }
  return { transform, load, resolveId };
}

test("search parts reconstruct the entire original index, including Unicode and locale identity", () => {
  const { transform, load, resolveId } = hooks();
  const source = JSON.stringify({
    title: "x".repeat(149_989) + "🧩",
    index: "word".repeat(500_000),
  });

  expect(() =>
    assertDocsChunkBudget({
      fileName: "index.js",
      code: `export default ${JSON.stringify(source)}`,
      moduleIds: ["/@localSearchIndexnext"],
    }),
  ).toThrow("budget");

  const transformed = transform.call(
    { environment: { name: "client" } },
    `export default ${JSON.stringify(source)}`,
    "/@localSearchIndexnext",
  );
  if (!transformed || typeof transformed !== "object" || !transformed.code) {
    throw new TypeError("Expected split search wrapper");
  }
  const imports = [...transformed.code.matchAll(/import part\d+ from (".*");/gu)];

  expect(imports.length).toBeGreaterThan(1);

  const fragments = [];
  for (const [, quotedId] of imports) {
    const id = JSON.parse(quotedId);
    if (typeof id !== "string") throw new TypeError("Expected module ID");

    expect(resolveId.call({}, id)).toBe(id);
    expect(searchPartChunkName(id)).toContain("next");

    const content = load.call({}, id);
    if (typeof content !== "string") throw new TypeError("Missing search part");
    assertDocsChunkBudget({ fileName: "part.js", code: content, moduleIds: [id] });
    const fragment = JSON.parse(content.slice("export default ".length));
    if (typeof fragment !== "string") throw new TypeError("Expected literal search part");
    fragments.push(fragment);
  }

  expect(fragments.join("")).toBe(source);
});

test("small indexes, locale routers, SSR, and ordinary code remain unchanged", () => {
  const { transform, resolveId, load } = hooks();
  for (const [environment, code, id] of [
    ["client", 'export default "small"', "/@localSearchIndexnext"],
    ["client", "export default {}", "/@localSearchIndex"],
    ["ssr", "ordinary code", "/@localSearchIndexnext"],
    ["client", "ordinary code", "/application.ts"],
  ]) {
    expect(transform.call({ environment: { name: environment } }, code, id)).toBeUndefined();
  }

  expect(searchPartChunkName("/application.ts")).toBeUndefined();
  expect(resolveId.call({}, "/application.ts")).toBeUndefined();
  expect(load.call({}, "/application.ts")).toBeUndefined();
});

test("changed upstream module formats fail visibly instead of dropping search data", () => {
  const { transform } = hooks();

  expect(() =>
    transform.call(
      { environment: { name: "client" } },
      "const value = 1;",
      "/@localSearchIndexnext",
    ),
  ).toThrow("Unexpected search index module");
  expect(() =>
    transform.call(
      { environment: { name: "client" } },
      "export default {}",
      "/@localSearchIndexnext",
    ),
  ).toThrow("Expected serialized search index");
});
