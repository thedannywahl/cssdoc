import type { EmbeddedOptionsProvider } from "@cssdoc/language-server";
import { expect, test, vi } from "vite-plus/test";

vi.mock(import("@cssdoc/language-server"), () => ({
  startLanguageServer: vi.fn<(embedded?: EmbeddedOptionsProvider) => void>(),
}));

test("the bundled server entry starts the shared language server", async () => {
  const { startLanguageServer } = await import("@cssdoc/language-server");
  await import("../src/server-main.ts");

  expect(startLanguageServer).toHaveBeenCalledOnce();

  const embedded = vi.mocked(startLanguageServer).mock.calls[0][0];
  if (!embedded) throw new Error("Missing embedded options provider");

  expect(embedded("/workspace/component.ts").resolveInterpolations).toBeTypeOf("function");
  expect(embedded("/workspace/component.css")).toEqual({});
});
