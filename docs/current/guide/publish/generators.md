# Export to other tools

Pick the format the receiving tool already understands.

| Destination                                | Format                                                                                          |
| ------------------------------------------ | ----------------------------------------------------------------------------------------------- |
| Web component documentation tools          | [Custom Elements Manifest](/api/packages/@cssdoc/cem/functions/writeCem)                        |
| A design token pipeline                    | [DTCG tokens](/api/packages/@cssdoc/dtcg/functions/writeDtcg) from declared custom properties   |
| VS Code's built-in CSS and HTML completion | [VS Code custom data](/api/packages/@cssdoc/vscode-custom-data/functions/writeVscodeCustomData) |

## Export a web component's shadow part

For example, put this in `toggle.css` to document a shadow part that consumers can style:

```css [toggle.css]
/**
 * @component x-toggle - Switches a setting on or off.
 * @selector x-toggle
 * @csspart label — The text beside the switch.
 */
x-toggle {
  display: inline-flex;
}

x-toggle::part(label) {
  font-weight: 600;
}
```

```sh
npm install -D @cssdoc/index@next @cssdoc/cem@next
```

Save this as `export-manifest.mjs` next to the stylesheet:

```js [export-a-web-component-s-shadow-part.mjs.txt]
import { readFileSync } from "node:fs";

import { writeCem } from "@cssdoc/cem";
import { createIndex } from "@cssdoc/index";

const index = createIndex(readFileSync("toggle.css", "utf8"));
writeCem({ index });
```

Run `node export-manifest.mjs`. Open `custom-elements.json` and look for the `x-toggle` declaration
with `label` under `cssParts`.

The generators accept either an index or a resolved project. Pass a project for source-aware
privacy projection across files and providers. Manifest and VS Code custom-data descriptions render
structured links to workspace records as relative Markdown page links (`./name.md`); provider links
use their configured base URL. Set `baseHref` and `destinations` on `toCem`, `writeCem`,
`cssCustomData`, `htmlCustomData`, or `writeVscodeCustomData` when the Markdown pages live elsewhere
or use custom paths. For example, `{ baseHref: "/api", destinations: { "component:button":
"forms/button" } }` links to `/api/forms/button.md`.

## Export tokens and editor data

The DTCG generator groups declared custom properties by record. It maps CSS syntax `<color>`,
`<length>`, and `<time>` to `color`, `dimension`, and `duration`; `<number>`, `<integer>`, and
`<percentage>` map to `number`. Inline links in descriptions become their display text. Unmapped
syntax omits `$type`. Duplicate record names and names containing `.` fail rather than producing
ambiguous groups.

VS Code custom data includes component classes and modifiers for HTML class completion, and declared
custom properties for CSS completion. After generating the files, point the editor at them:

```jsonc [export-tokens-and-editor-data.jsonc]
{
  "css.customData": [".vscode/css-custom-data.json"],
  "html.customData": [".vscode/html-custom-data.json"],
}
```
