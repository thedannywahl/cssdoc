# SassDoc grammar

The benchmark supplies the same SassDoc grammar to both tokenizers so the expanded SCSS corpus
doesn't silently omit an embedded grammar. This differs from the ordinary Shiki bundled-grammar
baseline, which doesn't provide `source.sassdoc`.

`sassdoc.tmLanguage.json` is copied and reformatted from
[VS Code](https://github.com/microsoft/vscode/blob/e8bf2a22b6d1b10e36263bfed8f73877ba3dba0f/extensions/scss/syntaxes/sassdoc.tmLanguage.json)
at commit `e8bf2a22b6d1b10e36263bfed8f73877ba3dba0f`, Git blob
`030cda708d41ec2f06a29dcc0da49c87475a9a39`. It was converted from
[atom/language-sass](https://github.com/atom/language-sass/tree/303bbf0c250fe380b9e57375598cfd916110758b).
Their license notices are retained alongside it.
