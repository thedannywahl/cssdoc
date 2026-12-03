# Export to other tools

Pick the format the receiving tool already understands.

| Destination                                | Format                                                                                          |
| ------------------------------------------ | ----------------------------------------------------------------------------------------------- |
| Web component documentation tools          | [Custom Elements Manifest](/api/packages/@cssdoc/cem/functions/writeCem)                        |
| A design token pipeline                    | [DTCG tokens](/api/packages/@cssdoc/dtcg/functions/writeDtcg) from declared custom properties   |
| VS Code's built-in CSS and HTML completion | [VS Code custom data](/api/packages/@cssdoc/vscode-custom-data/functions/writeVscodeCustomData) |

## Export a web component's shadow part

For example, put this in `toggle.css` to document a shadow part that consumers can style:

```css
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
npm install -D @cssdoc/cssdoc @cssdoc/cem
```

Save this as `export-manifest.mjs` next to the stylesheet:

```js
import { readFileSync } from "node:fs";

import { writeCem } from "@cssdoc/cem";
import { createIndex } from "@cssdoc/cssdoc";

const index = createIndex(readFileSync("toggle.css", "utf8"));
writeCem({ index });
```

Run `node export-manifest.mjs`. Open `custom-elements.json` and look for the `x-toggle` declaration
with `label` under `cssParts`.

The generators accept either an index or a resolved project. Pass a project for source-aware
privacy projection across files and providers. Manifest and VS Code custom-data descriptions render
structured links to workspace records as relative Markdown page links (`./name.md`); provider links
use their configured base URL.

## Export tokens and editor data

The DTCG generator groups declared custom properties by record. It maps CSS syntax `<color>`,
`<length>`, and `<time>` to `color`, `dimension`, and `duration`; `<number>`, `<integer>`, and
`<percentage>` map to `number`. Unmapped syntax omits `$type`, and duplicate record names with
declared tokens fail rather than overwrite a group.

VS Code custom data includes component classes and modifiers for HTML class completion, and declared
custom properties for CSS completion. After generating the files, point the editor at them:

```jsonc
{
  "css.customData": [".vscode/css-custom-data.json"],
  "html.customData": [".vscode/html-custom-data.json"],
}
```
