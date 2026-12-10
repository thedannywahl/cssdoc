# Function: parseCssDocs()

```ts
function parseCssDocs(css, options?): CssDocEntry[];
```

Defined in: [packages/core/src/parse.ts:732](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/parse.ts#L732)

Parse authored comments and stylesheet syntax into the authoring documentation model.

Configured record-opening tags divide the stylesheet in source order, including records inside
at-rules. CSS supplies surface facts; tags attach prose without inventing unmatched modifiers,
parts, or consumption. The full entry defaults to Markdown-aware prose. Results retain private
content: use a resolved project and an output adapter before publishing across sources.

## Parameters

### css

`string`

One complete stylesheet, optionally beginning with a BOM.

### options?

[`ParseOptions`](../interfaces/ParseOptions.md) = `{}`

Parser/configuration, convention overrides, and source metadata. This call doesn't
load cssdoc.json, discover project files, or resolve unavailable provider scopes automatically.

## Returns

[`CssDocEntry`](../interfaces/CssDocEntry.md)[]

One entry per configured record boundary in document order, or an empty array if none exist.

## Throws

If the selected CSS parser fails; tolerant doc-comment parsing is not a validity check.

## Example

```ts
import { parseCssDocs } from "@cssdoc/core";
const css = "/** @component button - Saves changes. */\n.button {}";
const [button] = parseCssDocs(css);
console.log(button.name, button.className); // button .button
```
