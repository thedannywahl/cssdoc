import { expect, test } from "vite-plus/test";

import { loadTypeScriptApi } from "../src/server/checker-loader.ts";

test("loads the TypeScript 7 compiler API", () => {
  const api = loadTypeScriptApi();
  try {
    const { sourceFile } = api.createSourceFile("/fixture.ts", "const value = 42;");

    expect(sourceFile.text).toBe("const value = 42;");
  } finally {
    api.close();
  }
});
