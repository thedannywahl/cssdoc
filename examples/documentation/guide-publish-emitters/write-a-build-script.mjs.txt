import { readFileSync } from "node:fs";

import { buildCssApi } from "@cssdoc/markdown";

buildCssApi({
  css: readFileSync("button.css", "utf8"),
  sourceKey: "button.css",
  outDir: "generated/css",
});
