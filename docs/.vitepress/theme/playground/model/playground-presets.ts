/** Playground inputs for one CSS naming convention. */
export interface Preset {
  label: string;
  css: string;
  config: string;
  html: string;
  source?: "embedded";
}

/** Commented examples for experimenting with the CSS. */
const cssSandbox = (propertyTag: string) => `

/* ─── Sandbox — uncomment a snippet to change the resolved model. ─── */

/* Extend → a new custom property shows under "Custom properties" (no ${propertyTag} tag needed). */
/* @property --tabs-radius { syntax: "<length>"; inherits: false; initial-value: 4px; } */

/* Extend → a new state, read straight from the selector, shows under "States". */
/* .tabs:state(loading) { opacity: 0.5; } */

/* Extend → a native pseudo-class state (kind "pseudo-class") shows under "States". */
/* .tabs:disabled { opacity: 0.4; } */

/* Extend → a shadow-DOM exposed part shows under "Shadow parts". */
/* .tabs::part(indicator) { height: 2px; } */

/* Break → "invalid-property-value": #F00 isn't a <length>. */
/* .tabs { --tabs-gap: #F00; } */
`;

/** Builds convention-specific consumer examples. */
const htmlSandbox = (
  valid: string,
  unknown: string,
  deprecated: string,
  unknownNote = "",
): string =>
  `

<!-- ─── Sandbox — uncomment a snippet to see a usage finding. ─── -->
<!-- Valid usage, no findings: -->
<!-- <div class="tabs ${valid}"></div> -->
<!-- Break → "unknown-modifier"${unknownNote}: -->
<!-- <div class="tabs ${unknown}"></div> -->
<!-- Break → "deprecated-modifier": -->
<!-- <div class="tabs ${deprecated}"></div> -->
`;

/** Builds the base tabs consumer example. */
const tabsHtml = (modifier: string): string => `<div class="tabs ${modifier}">
  <ul class="list">
    <li class="tab">One</li>
  </ul>
  <div class="panel">Panel one</div>
</div>`;

/** Builds convention presets from the release's own example files. */
export function createPresets(
  examples: Record<"bem" | "rscss" | "bare", { css: string; config: string }>,
  propertyTag = "@cssproperty",
): Record<string, Preset> {
  return {
    bem: {
      label: "BEM",
      css: examples.bem.css + cssSandbox(propertyTag),
      config: examples.bem.config,
      html: tabsHtml("tabs--vertical") + htmlSandbox("tabs--vertical", "tabs--huge", "tabs--boxed"),
    },
    rscss: {
      label: "rscss",
      css: examples.rscss.css + cssSandbox(propertyTag),
      config: examples.rscss.config,
      html:
        tabsHtml("-orientation-vertical") +
        htmlSandbox("-orientation-vertical", "-orientation-huge", "-variant-boxed"),
    },
    bare: {
      label: "bare",
      css: examples.bare.css + cssSandbox(propertyTag),
      config: examples.bare.config,
      html:
        tabsHtml("vertical") +
        htmlSandbox(
          "vertical",
          "huge",
          "boxed",
          ' (off for bare — set "unknown-modifier" to "warn" in the config to see it)',
        ),
    },
  };
}
