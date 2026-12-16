import { parseCssDocs } from "@cssdoc/core";
import { expect, test } from "vite-plus/test";

import { renderIndex } from "../src/index.ts";
import { CSS } from "./html-fixture.ts";

test("renderIndex uses a custom title", () => {
  expect(renderIndex(parseCssDocs(CSS), { title: "My CSS" })).toContain("<h1>My CSS</h1>");
});
