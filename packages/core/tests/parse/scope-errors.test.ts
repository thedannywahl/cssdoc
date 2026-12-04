import type { ParseOptions } from "css-tree";
import { expect, test, vi } from "vite-plus/test";

import { ampStaysAtScope } from "../../src/parse/scope.ts";

vi.mock(import("css-tree"), async (importOriginal) => ({
  ...(await importOriginal()),
  parse: (selector: string, options?: ParseOptions): never => {
    if (selector === ".internal-error") throw new TypeError("Parser malfunction");
    const error = Object.assign(new SyntaxError("Invalid selector"), {
      source: selector,
      offset: 0,
      line: 1,
      column: 1,
      formattedMessage: "Invalid selector",
      sourceFragment: () => selector,
    });
    options?.onParseError?.(error, { type: "Raw", value: selector });
    throw new Error("The selector parser error callback did not throw");
  },
}));

test("scope tracking rejects parser fallbacks and propagates unexpected errors", () => {
  expect(ampStaysAtScope("&.broken")).toBe(false);
  expect(() => ampStaysAtScope(".internal-error")).toThrow("Parser malfunction");
});
