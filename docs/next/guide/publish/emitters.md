# Generate documentation

Turn the `button.css` from [Document a component](/guide/write/authoring) into a Markdown page and an
index. You can open the generated files locally or include them in a docs site.

## Build Markdown pages

```sh
npm install -D @cssdoc/markdown
```

Save this as `build-css-docs.mjs` next to `button.css`:

```js
import { readFileSync } from "node:fs";

import { buildCssApi } from "@cssdoc/markdown";

buildCssApi({
  css: readFileSync("button.css", "utf8"),
  sourceKey: "button.css",
  outDir: "generated/css",
});
```

Run `node build-css-docs.mjs` from that directory and open `generated/css/button.md`. Look for
the button summary, the quiet modifier, and the description of `--button-radius`. The build also
writes `index.md` and `css-sidebar.json`.

The build tracks generated pages in `.cssdoc-pages.json` and removes only previously tracked pages
that are no longer generated. It leaves other files alone. On the first build after upgrading,
older generated pages aren't tracked yet; review and remove any stale pages yourself.
HTML and per-record JSON builds use separate manifests and follow the same cleanup rule, including
removing a previously generated JSON index or schema when that option is turned off.

For several files, load the configured project and pass it instead of `css`:

```js
import { CssDocConfigFile, loadProject } from "@cssdoc/config";
import { buildCssApi } from "@cssdoc/markdown";

const project = loadProject(CssDocConfigFile.loadFile("cssdoc.json"));
buildCssApi({ project, outDir: "generated/css" });
```

HTML, JSON, and llms emitters also accept a resolved project. It supplies the original lookup and
configuration for privacy projection, and incomplete projects report their loading errors instead
of writing partial output. Single-source Markdown, HTML, JSON, and llms builds require a portable
`sourceKey`.

For in-memory output, use `renderEntry` and `renderIndex` for Markdown, `renderPage` and
`renderIndex` for HTML, `renderJson` for a JSON snapshot, or `renderLlms` for a digest.
`parseSidebar` validates an existing Markdown sidebar before merging it and rejects malformed nodes.
Single-record renderers need `lookupFor` to resolve inline record links; without it, they show the
authored label or `reference` rather than exposing an unverified target.

The Markdown renderer accepts a `resolveToken(name)` hook to supply a consumed property's syntax
and value, `resolveSource(entry)` for source links, `importSnippet(entry)` for usage snippets, and
`sectionOrder` to reorder or omit sections. Without `resolveToken`, consumed properties appear by
name. See the [Markdown API](/api/packages/@cssdoc/markdown/) for the complete options.
The HTML renderer also accepts `sectionOrder`, using the same section keys and remark-kind aliases.

When you set `destinations` programmatically, each slash-separated path segment must use lowercase
letters or digits, with optional hyphens, and must not be a reserved Windows device name. Don't
include a file extension. Builds validate destinations before writing files. Derived record names
must also avoid reserved Windows device names; configure a portable destination when needed.

## Choose another output

| I want to…                                                 | Use                                                              |
| ---------------------------------------------------------- | ---------------------------------------------------------------- |
| Publish pages I can open directly in a browser             | [HTML](/api/packages/@cssdoc/html/functions/buildHtml)           |
| Pass the full data model to a script or another build step | [JSON](/api/packages/@cssdoc/json/functions/writeJson)           |
| Give a language model a condensed description of the CSS   | [llms.txt](/api/packages/@cssdoc/llms/functions/writeLlms)       |
| Add CSS pages to an existing TypeDoc site                  | [Publish alongside TypeDoc](/guide/publish/publish-with-typedoc) |
| Feed another tool a standard file format                   | [Export to other tools](/guide/publish/generators)               |

HTML navigation links accept relative URLs, HTTP(S), and `mailto:`. Unsafe destinations render as
unlinked text.

Markdown, HTML, and the LLM digest include consumed custom properties alongside declared properties.

Markdown escapes Vue-sensitive prose and unsafe link destinations; llms output also escapes authored
HTML and Vue interpolation outside code spans. Both preserve safe links to resolved records.
For links from a digest to generated Markdown pages, set `baseHref` and `destinations` to match
the page build.

Standalone HTML renders GitHub-flavored Markdown prose and examples. Raw HTML is escaped; prose links accept
relative URLs, HTTP(S), and `mailto:`, while images accept relative URLs and HTTP(S). Unsafe links
and image sources are omitted.

JSON output is a versioned snapshot with `modelSchemaVersion` and `entries`. `cssDocSchema` validates
the envelope, while `cssDocEntrySchema` describes an individual record. Each per-record file uses the
same envelope with exactly one entry. Per-record output supports `destinations` and validates
output paths and collisions before writing. Each `index.json` row includes a `path` relative to the
index file. Outputs omit private content
by default; use a resolved project when references span files or providers so their original scope is
available to the projection.

## Select examples for your docs

If a stylesheet uses `@example docs -` to mark examples for publication, set
`render.exampleFilters.markdown` to `{ "labels": ["docs"], "includeUnlabeled": false }` in
`cssdoc.json` for TypeDoc. When calling `buildCssApi` directly, pass the same filter as
`exampleFilter`. See [example filtering](/reference/project/config#example-filtering) for the
matching rules and the other output surfaces.
