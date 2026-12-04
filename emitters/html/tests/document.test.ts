import { parseCssDocs } from "@cssdoc/core";
import { expect, test } from "vite-plus/test";

import { renderPage } from "../src/index.ts";
import { CSS } from "./html-fixture.ts";

test("renderPage produces a standalone, escaped HTML document", () => {
  const [button] = parseCssDocs(CSS);
  const html = renderPage(button);

  expect(html.startsWith("<!doctype html>")).toBe(true);
  expect(html).toContain("<style>");
  expect(html).toContain('<link rel="icon" href="data:image/svg+xml;base64,');
  expect(html).toContain("<code>.button</code>");
  expect(html).toContain("<h2>Modifiers</h2>");
  expect(html).toContain(".-color-secondary");
  expect(html).toContain("<h2>Annotations</h2>");
  expect(html).toContain("Keyboard focus stays visible.");
  expect(html).toContain("<strong>Refs:</strong>");
});
