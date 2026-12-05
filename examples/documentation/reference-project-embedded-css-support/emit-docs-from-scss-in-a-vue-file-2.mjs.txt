import { readFileSync } from "node:fs";

import { buildCssApi } from "@cssdoc/markdown";

buildCssApi({
  css: readFileSync("Card.vue", "utf8"),
  sourceKey: "Card.vue",
  lang: "html",
  outDir: "generated/css",
});
