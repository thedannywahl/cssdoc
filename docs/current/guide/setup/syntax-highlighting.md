# Set up syntax highlighting

The cssdoc syntax packages provide highlighting for editor integrations. Their shared tag vocabulary
comes from `@cssdoc/spec`.

## CodeMirror

The extensions use CodeMirror 6 as peer dependencies. Install `@codemirror/state` and
`@codemirror/view`; `@cssdoc/codemirror` also needs `@codemirror/language`.

Add cssdoc highlighting after the CSS language extension:

```ts [codemirror.ts.txt]
import { css } from "@codemirror/lang-css";
import { cssdocHighlight } from "@cssdoc/codemirror";
import { EditorView, basicSetup } from "codemirror";

new EditorView({
  extensions: [basicSetup, css(), cssdocHighlight()],
  parent: document.body,
});
```

The extension scans comment nodes, not CSS at-rules. Pass a `CssDocConfiguration` to
`cssdocHighlight` for custom and disabled tags. Override its base theme using `cm-cssdoc-*`
classes; the [API](/api/packages/@cssdoc/codemirror/) lists the token kinds.

For grammarkdown documents, use `grammarkdownHighlight()` from
`@cssdoc/grammarkdown-codemirror` without another language extension. Its
`tokenizeGrammarkdown(text)` helper returns token kinds and offsets without an editor. The theme
uses `cm-grammarkdown-*` classes.

## TextMate and Shiki

Register the cssdoc injection with Shiki or VitePress:

```ts [textmate-and-shiki.ts.txt]
import cssdoc from "@cssdoc/tmlanguage";

export default {
  markdown: { languages: [cssdoc] },
};
```

The raw grammar is exported as `@cssdoc/tmlanguage/cssdoc.injection.tmLanguage.json`, with scope
`text.cssdoc`; inject it into `source.css` in a TextMate host. It highlights cssdoc syntax inside
doc comments, not source-language at-rules. The legacy `cssdocAtRules` injection remains available
for compatibility but no longer matches anything.

For grammarkdown, the default export of `@cssdoc/grammarkdown-tmlanguage` is a Shiki language.
The package also exports `grammarkdown.tmLanguage.json` with scope `source.grammarkdown`.
