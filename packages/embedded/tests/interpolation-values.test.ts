import { expect, test } from "vite-plus/test";

import { cssValueSites } from "../../index/src/index.ts";
import { projectCssWithInterpolations } from "../src/index.ts";

test("embedded projection exposes dynamic value sites without masked values", () => {
  const source = [
    "const styles = css`",
    ".card { --gap: ${spacing}px; --${name}: 1px; --color: red; }",
    "`;",
  ].join("\n");
  const projection = projectCssWithInterpolations(source, { host: "js" });
  const sites = cssValueSites(projection.css, { interpolations: projection.interpolations });

  expect(sites.assignments.map(({ name }) => name)).toEqual(["--color"]);
  expect(sites.dynamicAssignments).toMatchObject([{ name: "--gap", loc: { start: { line: 2 } } }]);
  expect(sites.dynamicAssignments?.[0]).not.toHaveProperty("value");
});

test("projection reports the original UTF-16 ranges of multiple embedded CSS regions", () => {
  const source = "😀\nconst a = css`.a { color: ${tone}; }`;\nconst b = css`.b {}`;";
  const projection = projectCssWithInterpolations(source, { host: "js" });

  expect(
    projection.regions?.map(({ start, end, host, dialect }) => ({
      text: source.slice(start, end),
      host,
      dialect,
    })),
  ).toEqual([
    { text: ".a { color: ${tone}; }", host: "js", dialect: "css" },
    { text: ".b {}", host: "js", dialect: "css" },
  ]);
});
