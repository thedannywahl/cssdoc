import { strict as assert } from "node:assert";
import { env } from "node:process";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

import { serve } from "vitepress";

/** Run a built-docs check against a temporary preview server. */
export async function withDocsPreview<T>(
  check: (origin: string, base: string) => Promise<T>,
): Promise<T> {
  const docs = fileURLToPath(new URL("../", import.meta.url));
  const app = await serve({ root: docs, port: 0 });
  try {
    const address = app.server.address();
    assert.ok(address !== null && typeof address !== "string", "Preview server has no TCP address");
    return await check(`http://127.0.0.1:${address.port}`, env.DOCS_BASE ?? "/");
  } finally {
    await promisify(app.server.close.bind(app.server))();
  }
}
