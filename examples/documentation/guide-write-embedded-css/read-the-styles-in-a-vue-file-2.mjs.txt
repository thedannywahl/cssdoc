import { readFileSync } from "node:fs";

import { parseCssDocsFromSource } from "@cssdoc/embedded";

const source = readFileSync("Button.vue", "utf8");
const [button] = parseCssDocsFromSource(source, { filename: "Button.vue" });
console.log(button.name, button.className);
