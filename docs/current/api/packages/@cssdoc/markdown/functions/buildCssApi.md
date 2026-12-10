# Function: buildCssApi()

```ts
function buildCssApi(options): BuildCssApiResult;
```

Defined in: [emitters/markdown/src/build.ts:210](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/markdown/src/build.ts#L210)

Build Markdown record pages, an index, and a TypeDoc/VitePress-compatible sidebar.

Choose a resolved project, a source-backed index, or one CSS source with a portable sourceKey.
Project mode retains original lookup contexts for inherited/private references. Entries are
projected before publication and sorted by name. All destinations and support-file collisions
are checked before writes; subsequent filesystem operations can still fail independently.

The generated-page manifest tracks this builder's files. A later successful build removes only
previously tracked pages that are no longer generated; unrelated files and untracked old output
are retained. Hook options customize rendering without changing the discovered CSS surface.

## Parameters

### options

[`BuildCssApiOptions`](../interfaces/BuildCssApiOptions.md)

Input mode, output directory, destinations, sidebar settings, and rendering hooks.

## Returns

[`BuildCssApiResult`](../interfaces/BuildCssApiResult.md)

Selected entries and the page, index, and sidebar paths written by this invocation.

## Throws

If input modes conflict, source identity is invalid, project loading is incomplete,
CSS parsing fails, destinations collide, the manifest is invalid, or an I/O operation fails.

## Example

```ts
import { buildCssApi } from "@cssdoc/markdown";
const result = buildCssApi({
  css: "/** @component button - Saves changes. */\n.button {}",
  sourceKey: "src/button.css",
  outDir: "generated/css",
});
console.log(result.pages);
```
