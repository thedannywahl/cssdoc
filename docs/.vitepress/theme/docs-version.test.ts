import { expect, test } from "vite-plus/test";

import { docsVersionPath } from "./docs-version.ts";

test("preserves relative guide paths when switching documentation versions", () => {
  expect(docsVersionPath("/guide/config.html", "/", "0.20.0")).toBe("/0.20.0/guide/config.html");
  expect(docsVersionPath("/0.20.0/guide/config.html", "/", "1.0.0")).toBe("/guide/config.html");
});

test("preserves the project-pages base under both version prefixes", () => {
  expect(docsVersionPath("/preview/guide/config.html", "/preview/", "0.20.0")).toBe(
    "/preview/0.20.0/guide/config.html",
  );
  expect(docsVersionPath("/preview/0.20.0/guide/config.html", "/preview/", "1.0.0")).toBe(
    "/preview/guide/config.html",
  );
});
