# @cssdoc/typedoc

A [TypeDoc](https://typedoc.org) plugin that makes CSS docs ride along with a TS API-docs build. After
TypeDoc renders, it emits CSS reference pages (via [`@cssdoc/markdown`](../../emitters/markdown)) into
the output directory and merges them into `typedoc-sidebar.json` — so the CSS reference themes
identically and sits in the same navigation.

## Install

```sh
npm i -D @cssdoc/typedoc typedoc typedoc-plugin-markdown
```

## Setup

```jsonc
// typedoc.json
{
  "plugin": ["typedoc-plugin-markdown", "typedoc-vitepress-theme", "@cssdoc/typedoc"],
  "cssdocConfig": "./cssdoc.json",
  "cssdocOut": "css",
  "cssdocLabel": "CSS",
  "cssdocBaseHref": "/api/css/",
}
```

| Option                   | Meaning                                                                         |
| ------------------------ | ------------------------------------------------------------------------------- |
| `cssdocConfig`           | Project config path; defaults to the nearest config from the working directory. |
| `cssdocOut`              | Output subdirectory for the CSS pages (default `css`).                          |
| `cssdocLabel`            | Sidebar section label (default `CSS`).                                          |
| `cssdocBaseHref`         | Link prefix for the pages/sidebar (default `<cssdocOut>/`).                     |
| `cssdocGlobalPrecedence` | Modifier precedence: `base` (default) or `global`; other values are rejected.   |

The plugin reads project `sources` from the cssdoc config, just like linting. Omit `sources` to
discover authored stylesheets. Point `sources` at compiled output only when it retains doc comments.

## Programmatic use

For finer control (e.g. injecting a token `resolveToken` hook), call `emitCssApi` directly from your
own build script:

```ts
import { CssDocConfigFile, loadProject } from "@cssdoc/config";
import { emitCssApi } from "@cssdoc/typedoc";

const configFile = CssDocConfigFile.loadFile("cssdoc.json");
emitCssApi({
  outputDirectory: "docs/api",
  project: loadProject(configFile),
  configFile,
  baseHref: "/api/css/",
  resolveToken: (name) => myTokenIndex.get(name),
});
```

`emitCssApi` forwards Markdown builder options, including rendering hooks, visibility, providers,
and destinations. A resolved project keeps the same source scope and privacy context as linting.
For a single source, pass its text as `css` and its portable path as `sourceKey`.

Existing sidebars are validated before merging. Malformed nodes cause a `TypeError`, leaving the
sidebar file unchanged.

## License

MIT
