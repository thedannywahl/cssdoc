import { expect, test } from "vite-plus/test";

import { safeProseUrl } from "../../src/prose/url.ts";

test("rejects malformed absolute URLs", () => {
  expect(safeProseUrl("https://[")).toBe(false);
  expect(safeProseUrl("https://example.com:invalid")).toBe(false);
});
