import bareConfig from "../../archive/0.18/examples/cssdoc.bare.jsonc?raw";
import bemConfig from "../../archive/0.18/examples/cssdoc.json?raw";
import rscssConfig from "../../archive/0.18/examples/cssdoc.rscss.json?raw";
import { createPresets } from "./playground-presets.ts";
import type { Preset } from "./playground-presets.ts";

import bareCss from "../../archive/0.18/examples/tabs.bare.css?raw";
import bemCss from "../../archive/0.18/examples/tabs.css?raw";
import rscssCss from "../../archive/0.18/examples/tabs.rscss.css?raw";

/** Built-in release examples keyed by convention. */
export const presets: Record<string, Preset> = createPresets({
  bem: { css: bemCss, config: bemConfig },
  rscss: { css: rscssCss, config: rscssConfig },
  bare: { css: bareCss, config: bareConfig },
});
