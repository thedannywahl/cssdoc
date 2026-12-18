# @cssdoc/language-server

The cssdoc language server exposes diagnostics, completions, hover, definitions, and other editor
features through LSP, using [`@cssdoc/providers`](https://www.npmjs.com/package/@cssdoc/providers).

Programmatic `CssDocLanguageService` hosts can supply an `EmbeddedOptionsProvider` as the third
constructor argument to enable parser-backed JavaScript template scanning and interpolation
resolution. Pair `openDocument` and `closeDocument` to bound parser caches to open documents.
If the host source has a syntax error, analysis uses the baseline scanner and reports a
`cssdoc-host-parser` diagnostic.

The standalone server selects Oxc and falls back to Babel if its native binding is unavailable.
The bundled VS Code server uses Babel so the extension doesn't need a native binary.
Hover and go-to-definition follow uniquely resolved local component selector interpolations,
including unsaved edits. For configured project sources, they also follow relative imports.
Ambiguous or unresolved references don't produce a navigation target.

For open JavaScript and TypeScript templates under a workspace `tsconfig.json`, the server also
uses TypeScript to resolve props-function returns with a finite set of string literal types.
It uses unsaved source and imported-type edits, and falls back to a family when the type isn't
finite or has more than 256 alternatives. The checker loads only when a matching project exists.

For VS Code and compatible editors, install the bundled extension from
[VS Code Marketplace](https://marketplace.visualstudio.com/items?itemName=cssdoc.cssdoc-vscode)
or [Open VSX](https://open-vsx.org/extension/cssdoc/cssdoc-vscode).

<!-- cssdoc-docs-link -->

[Documentation](https://cssdoc.dev/next/reference/project/language-server) | [API Reference](https://cssdoc.dev/next/api/packages/@cssdoc/language-server/)
