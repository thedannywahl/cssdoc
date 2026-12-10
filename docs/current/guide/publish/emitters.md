# Generate documentation

Turn the button from [Document a component](/guide/write/authoring) into Markdown pages.
Use Node.js 26 or later and run these commands beside button.css.

## Install the emitter

```sh
npm install -D @cssdoc/markdown@next
```

## Write a build script

Save this as build-css-docs.mjs:

```js [write-a-build-script.mjs.txt]
import { readFileSync } from "node:fs";

import { buildCssApi } from "@cssdoc/markdown";

buildCssApi({
  css: readFileSync("button.css", "utf8"),
  sourceKey: "button.css",
  outDir: "generated/css",
});
```

Run `node build-css-docs.mjs`. Open generated/css/button.md: it contains the button description,
quiet modifier, and consumed custom property. The build also writes index.md and css-sidebar.json.
The sourceKey is a portable project-relative identity, not an absolute machine path.

## Build a project

For multiple files, install @cssdoc/config and create cssdoc.json:

```sh
npm install -D @cssdoc/config@next
```

Keep its installed version aligned with @cssdoc/markdown.

```json [build-a-project.json]
{
  "configVersion": 1,
  "sources": ["src/**/*.css"]
}
```

Use the project loader in your build script:

```js [build-a-project-2.mjs.txt]
import { CssDocConfigFile, loadProject } from "@cssdoc/config";
import { buildCssApi } from "@cssdoc/markdown";

const project = loadProject(CssDocConfigFile.loadFile("cssdoc.json"));
buildCssApi({ project, outDir: "generated/css" });
```

The resolved project supplies cross-file references and the original context for private links.
Fix project loading errors before publishing. Builds remove only previously tracked generated pages;
review older untracked output yourself after upgrading.

## Choose an output

| Task                                 | Next step                                            |
| ------------------------------------ | ---------------------------------------------------- |
| Standalone browser pages             | [HTML API](/api/packages/@cssdoc/html/)              |
| Model JSON or schema                 | [JSON API](/api/packages/@cssdoc/json/)              |
| A compact LLM digest                 | [llms API](/api/packages/@cssdoc/llms/)              |
| CSS pages in TypeDoc                 | [TypeDoc guide](/guide/publish/publish-with-typedoc) |
| Web component, token, or editor data | [Generator guide](/guide/publish/generators)         |

See [output reference](/reference/project/outputs) for input modes, paths, privacy, and cleanup,
or [render settings](/reference/project/config-render) for sections and example selection.
