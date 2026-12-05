import type { CssDocEntry } from "@cssdoc/core";
import { parseCssDocs } from "@cssdoc/cssdoc";

const entries: CssDocEntry[] = parseCssDocs("/** @component button */ .button {}");
const names: string[] = entries.map((entry) => entry.name);
console.log(names);
