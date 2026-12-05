import { readFileSync } from "node:fs";

import { buildCssApi } from "@cssdoc/markdown";

buildCssApi({
  css: readFileSync("card.scss", "utf8"),
  sourceKey: "card.scss",
  dialect: "scss",
  outDir: "generated/css",
});
