import { readFileSync } from "node:fs";

import { writeCem } from "@cssdoc/cem";
import { createIndex } from "@cssdoc/cssdoc";

const index = createIndex(readFileSync("toggle.css", "utf8"));
writeCem({ index });
