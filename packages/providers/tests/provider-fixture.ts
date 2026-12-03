import { createIndex, type CssDocIndex } from "@cssdoc/index";

const CSS = `
/**
 * @component button - The primary action control.
 * @modifier -color-secondary — A lower-emphasis action.
 * @modifier -variant-old {@deprecated} {@replacement -color-secondary}
 */
.button { color: red; }
.button.-color-secondary { color: blue; }
.button.-size-sm { font-size: small; }
.button.-variant-old { color: gray; }

/**
 * @component chip
 */
.chip { color: green; }
@property --chip-bg { syntax: "<color>"; inherits: false; }
`;

export const index: CssDocIndex = createIndex(CSS, {
  file: "components.css",
  modifierConvention: "rscss",
});
