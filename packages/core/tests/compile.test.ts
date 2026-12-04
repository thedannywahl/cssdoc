import { expect, test } from "vite-plus/test";

import { compileCustomMediaDeclarations } from "../src/compile.ts";

test("compiles inline boolean and query values, ignoring malformed declarations", () => {
  const css = `
@custom-media --enabled true;
@custom-media --disabled false;
@custom-media --screen (width >= 40rem);
@custom-media --invalid;
/**
 * @component shell
 * @structure
 * .shell {
 *   @nav (--enabled) {}
 *   @nav (--disabled) {}
 *   @nav (--screen) {}
 *   @nav (--invalid) {}
 * }
 */
.shell {}
`;

  expect(compileCustomMediaDeclarations(css)).toBe(
    "@custom-media --disabled false;\n" +
      "@custom-media --enabled true;\n" +
      "@custom-media --invalid true;\n" +
      "@custom-media --screen (width >= 40rem);\n",
  );
  expect(
    compileCustomMediaDeclarations(css, {
      resolveValue: (profile) => (profile === "--enabled" ? false : undefined),
    }),
  ).toContain("@custom-media --enabled false;");
});
