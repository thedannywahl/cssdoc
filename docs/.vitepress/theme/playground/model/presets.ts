import bareConfig from "../../../../../examples/tabs-bare/cssdoc.jsonc?raw";
import bemConfig from "../../../../../examples/tabs-bem/cssdoc.json?raw";
import rscssConfig from "../../../../../examples/tabs-rscss/cssdoc.json?raw";
import { createPresets } from "./playground-presets.ts";
import type { Preset } from "./playground-presets.ts";

import bareCss from "../../../../../examples/tabs-bare/tabs.css?raw";
import bemCss from "../../../../../examples/tabs-bem/tabs.css?raw";
import rscssCss from "../../../../../examples/tabs-rscss/tabs.css?raw";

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
