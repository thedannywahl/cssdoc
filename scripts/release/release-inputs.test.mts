import { expect, test } from "vite-plus/test";

import { requiredEnvironment } from "./release-inputs.mts";

test("requires a nonempty named environment input without altering its value", () => {
  expect(requiredEnvironment("TOKEN", " value ")).toBe(" value ");
  expect(() => requiredEnvironment("TOKEN", undefined)).toThrow("Missing required TOKEN");
  expect(() => requiredEnvironment("TOKEN", "")).toThrow("Missing required TOKEN");
});
