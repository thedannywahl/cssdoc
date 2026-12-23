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
export const presets: Record<string, Preset> = {
  ...createPresets(
    {
      bem: { css: bemCss, config: bemConfig },
      rscss: { css: rscssCss, config: rscssConfig },
      bare: { css: bareCss, config: bareConfig },
    },
    "@property",
  ),
  interpolation: {
    label: "Interpolation",
    source: "embedded",
    config: bemConfig,
    css: `<script>
const styles = css\`
  /**
   * @component card - A card with a dynamic size modifier.
   * @modifier card--size-* - A size selected at runtime.
   */
  .card { padding: 1rem; }
  .card--size-\${size} { padding: 2rem; }
\`;
</script>`,
    html: `<div class="card card--size-large">Card</div>

<!-- The static prefix matches the card--size-* family. -->
<!-- Uncomment to see an unknown-modifier finding: -->
<!-- <div class="card card--color-red">Card</div> -->`,
  },
};
