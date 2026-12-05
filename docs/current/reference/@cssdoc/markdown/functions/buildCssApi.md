# Function: buildCssApi()

```ts
function buildCssApi(options): BuildCssApiResult;
```

Defined in: [emitters/markdown/src/build.ts:110](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/emitters/markdown/src/build.ts#L110)

Parse CSS and write the markdown reference to `outDir`.

## Parameters

### options

[`BuildCssApiOptions`](../interfaces/BuildCssApiOptions.md)

[BuildCssApiOptions](../interfaces/BuildCssApiOptions.md).

## Returns

[`BuildCssApiResult`](../interfaces/BuildCssApiResult.md)

The parsed entries and the paths written.

## Example

```ts
import { buildCssApi } from "@cssdoc/markdown";
import { readFileSync } from "node:fs";

buildCssApi({ css: readFileSync("dist/components.css", "utf8"), outDir: "docs/api/css" });
```
