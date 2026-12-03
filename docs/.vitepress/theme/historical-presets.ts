import bareConfig from "../../../fixtures/migration/0.20/cssdoc.bare.jsonc?raw";
import bemConfig from "../../../fixtures/migration/0.20/cssdoc.json?raw";
import rscssConfig from "../../../fixtures/migration/0.20/cssdoc.rscss.json?raw";
import { createPresets } from "./playground/model/playground-presets.ts";
import type { Preset } from "./playground/model/playground-presets.ts";

import bareCss from "../../../fixtures/migration/0.20/tabs.bare.css?raw";
import bemCss from "../../../fixtures/migration/0.20/tabs.css?raw";
import rscssCss from "../../../fixtures/migration/0.20/tabs.rscss.css?raw";

/** Frozen inputs for the last release that predates self-contained playground bundles. */
export const historicalPresets: Record<string, Preset> = createPresets({
  bem: { css: bemCss, config: bemConfig },
  rscss: { css: rscssCss, config: rscssConfig },
  bare: { css: bareCss, config: bareConfig },
});
