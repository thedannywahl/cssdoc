import { readFileSync } from "node:fs";

import { parseCssDocs } from "@cssdoc/core";

const css = readFileSync(new URL("./button.css", import.meta.url), "utf8");
const [button] = parseCssDocs(css);

console.log(button.name, button.className);
console.log(button.modifiers.map(({ name }) => name).join(", "));
