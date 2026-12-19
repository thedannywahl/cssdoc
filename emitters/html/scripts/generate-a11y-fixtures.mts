import { join } from "node:path";

import { buildHtml } from "../src/index.ts";

/** Isolated output directory for the synthetic pages. */
const output = process.argv[2];
if (!output) throw new Error("Pass an output directory for the generated accessibility fixtures.");

/** Record content covering the default page's documented surfaces. */
const css = `/**
 * @component card - Presents an item with actions.
 * @remarks usage - Use a clear heading and descriptive link text.
 * @deprecated - Use the panel component for new content.
 * @part .card__body - The card body.
 * @pseudo .card__body::before - A decorative marker.
 * @modifier .card--compact - Reduces spacing.
 * @cssstate :disabled - Indicates unavailable actions.
 * @property --card-gap - Spacing between card contents.
 * @example - <article class="card"><h2>Example card</h2><p>Card content.</p></article>
 */
.card { gap: var(--card-gap); }
.card--compact {}
.card:disabled {}
.card__body::before {}
/** @component button - Starts an action. */
.button {}`;

buildHtml({
  css,
  sourceKey: "components.css",
  outDir: join(output, "default"),
  destinations: { card: "nested/card" },
});

buildHtml({
  css: "/** @component button - A button. */ .button {}",
  sourceKey: "button.css",
  outDir: join(output, "custom"),
  theme: {
    id: "brand",
    contractVersion: 1,
    css: `:root {
      --cssdoc-color-background: #f5f8fc;
      --cssdoc-color-text: #18324a;
      --cssdoc-color-link: #075e9b;
      --cssdoc-font-family-body: "Atkinson Hyperlegible", system-ui, sans-serif;
    }`,
  },
  hooks: {
    sections: [
      {
        key: "custom:usage-note",
        title: "Usage note",
        render: ({ entry, escapeHtml }) => `<p>${escapeHtml(entry.name)} usage notes.</p>`,
      },
    ],
  },
});
