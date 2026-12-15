import { parseCssDocsFromSource } from "@cssdoc/embedded";
import { expect, test } from "vite-plus/test";

import { createBabelInterpolationResolver } from "../src/babel.ts";
import { createOxcInterpolationResolver } from "../src/oxc.ts";

test.each([
  ["Babel", createBabelInterpolationResolver],
  ["Oxc", createOxcInterpolationResolver],
])(
  "%s adapter resolves typed host source and preserves UTF-16 offsets",
  (_name, createResolver) => {
    const source = [
      'const label = "😀";',
      'const size: string = "big";',
      "/** @component card */",
      "const styles = css`.card {} .card--${ size /* comment */ } {}`;",
    ].join("\n");
    const [entry] = parseCssDocsFromSource(source, {
      host: "js",
      resolveInterpolations: createResolver("fixture.ts"),
    });

    expect(entry.modifiers.map(({ name }) => name)).toEqual(["card--big"]);
  },
);

test.each([
  ["Babel", createBabelInterpolationResolver],
  ["Oxc", createOxcInterpolationResolver],
])("%s adapter reports host parse errors", (_name, createResolver) => {
  const source = "/** @component card */ const styles = css`.card {}`; const = ;";

  expect(() =>
    parseCssDocsFromSource(source, {
      host: "js",
      resolveInterpolations: createResolver("fixture.ts"),
    }),
  ).toThrow("Unexpected token");
});

test.each([
  ["Babel", createBabelInterpolationResolver],
  ["Oxc", createOxcInterpolationResolver],
])("%s adapter parses TSX and rejects a binding with a possible write", (_name, createResolver) => {
  const source = [
    'let size: string = "big";',
    'size = "small";',
    "/** @component card */ const styles = css`.card {} .card--${size} {}`;",
    "const element = <div />;",
  ].join("\n");
  const [entry] = parseCssDocsFromSource(source, {
    host: "js",
    resolveInterpolations: createResolver("fixture.tsx"),
  });

  expect(entry.modifiers.map(({ name }) => name)).toEqual(["card--*"]);
});
