import bareConfig from "../../examples/cssdoc.bare.jsonc?raw";
import bemConfig from "../../examples/cssdoc.json?raw";
import rscssConfig from "../../examples/cssdoc.rscss.json?raw";
import { createPresets } from "./playground-presets.ts";
import type { Preset } from "./playground-presets.ts";

import bareCss from "../../examples/tabs.bare.css?raw";
import bemCss from "../../examples/tabs.css?raw";
import rscssCss from "../../examples/tabs.rscss.css?raw";

export type { Preset } from "./playground-presets.ts";

/** Built-in playground examples keyed by naming convention. */
export const presets: Record<string, Preset> = createPresets(
  {
    bem: { css: bemCss, config: bemConfig },
    rscss: { css: rscssCss, config: rscssConfig },
    bare: { css: bareCss, config: bareConfig },
  },
  "@property",
);
