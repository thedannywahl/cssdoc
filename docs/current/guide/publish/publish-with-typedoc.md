# Publish alongside TypeDoc

Add CSS documentation to an existing TypeDoc site that uses `typedoc-plugin-markdown` and
`typedoc-vitepress-theme`. The cssdoc plugin writes Markdown pages during the TypeDoc build and
adds them to the generated sidebar.

## Add the plugin to your build

```sh
npm install -D @cssdoc/typedoc@next
```

Add `@cssdoc/typedoc` to the end of your plugin list. In `typedoc.json`, point `cssdocConfig` at
the project config. For example, with `button.css` in the project root:

```json [add-the-plugin-to-your-build.json]
{
  "plugin": ["typedoc-plugin-markdown", "typedoc-vitepress-theme", "@cssdoc/typedoc"],
  "cssdocConfig": "./cssdoc.json",
  "cssdocBaseHref": "/api/css/"
}
```

Merge these fields into your existing TypeDoc config. Set `cssdocBaseHref` to the path where your
site serves the CSS pages. This example assumes TypeDoc output is served under `/api/`.

Run your usual TypeDoc build. In its output directory, check for `css/button.md` and a **CSS** group
in `typedoc-sidebar.json`. The plugin uses the config's `sources`, or discovers authored
stylesheets when `sources` is omitted. If `cssdocConfig` is omitted, it uses the nearest config from
the working directory. Only point `sources` at compiled CSS if it retains doc comments.
See the [TypeDoc integration reference](/api/packages/@cssdoc/typedoc/) for more options.

### Plugin options

| Option                   | Meaning                                                                         |
| ------------------------ | ------------------------------------------------------------------------------- |
| `cssdocConfig`           | Project config path; defaults to the nearest config from the working directory. |
| `cssdocOut`              | Output subdirectory for CSS pages; defaults to `css`.                           |
| `cssdocLabel`            | Sidebar section label; defaults to `CSS`.                                       |
| `cssdocBaseHref`         | Link prefix for pages and sidebar; defaults to `<cssdocOut>/`.                  |
| `cssdocGlobalPrecedence` | Modifier precedence: `base` (default) or `global`.                              |

Point `sources` at a compiled stylesheet explicitly if you want to document the built CSS. The
file must retain doc comments, and cssdoc lint uses that same project source.

## Emit programmatically

Call `emitCssApi` from a build script to pass Markdown rendering hooks such as `resolveToken`:

```ts [emit-programmatically.ts.txt]
import { CssDocConfigFile, loadProject } from "@cssdoc/config";
import { emitCssApi } from "@cssdoc/typedoc";

const configFile = CssDocConfigFile.loadFile("cssdoc.json");
const tokenIndex = new Map([["--accent", { syntax: "<color>", value: "rebeccapurple" }]]);
emitCssApi({
  outputDirectory: "docs/api",
  project: loadProject(configFile),
  configFile,
  baseHref: "/api/css/",
  resolveToken: (name) => tokenIndex.get(name),
});
```

`emitCssApi` forwards Markdown builder options, including rendering hooks, visibility, providers,
and destinations. For a single source, pass its text as `css` and its portable path as `sourceKey`.
The plugin validates an existing sidebar before merging; malformed nodes cause a `TypeError` without
changing the sidebar file.
