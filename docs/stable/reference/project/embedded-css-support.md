# Embedded CSS support

[Document embedded CSS](/guide/write/embedded-css) shows how to get started with a Vue file.

| CSS source                                         | File extensions                                              | Emitter options                        | Lint or editor setup                                                                                                                                           |
| -------------------------------------------------- | ------------------------------------------------------------ | -------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tagged templates such as styled-components and Lit | `.js`, `.jsx`, `.ts`, `.tsx`, `.mjs`, `.cjs`, `.mts`, `.cts` | `lang: "js"`                           | Include the host files in your editor scan. For Stylelint, use `postcss-styled-syntax` and put doc comments inside the template.                               |
| Style blocks                                       | `.html`, `.htm`, `.vue`, `.svelte`, `.astro`                 | `lang: "html"`                         | Put doc comments inside the style block. Include host files in your editor scan, or configure a Stylelint syntax for the host, such as `postcss-html` for Vue. |
| Fenced CSS                                         | `.md`, `.mdx`, `.markdown`                                   | `lang: "markdown"`                     | Include the Markdown files in your editor scan and write doc comments inside the CSS fence.                                                                    |
| Standalone SCSS or Less                            | `.scss`, `.less`                                             | `dialect: "scss"` or `dialect: "less"` | Include these stylesheets in your editor scan, or configure a Stylelint syntax for the dialect.                                                                |

SCSS and Less also work in supported style blocks with a `lang` attribute. For the editor's
scan settings, see [Set up your editor](/guide/setup/editor). cssdoc extracts CSS text from these hosts.
Object styles, indented Sass, and Stylus are outside the supported syntax.
Sass-labeled files and style blocks can use SCSS syntax; parse errors explain that indented Sass
isn't supported.

## Extraction

[`parseCssDocsFromSource`](/api/packages/@cssdoc/embedded/functions/parseCssDocsFromSource) uses
the filename to select a scanner. When calling an emitter, pass the host or dialect from the
table above. If you parse directly, use [`@cssdoc/dialects`](/api/packages/@cssdoc/dialects/)
to select a parser. cssdoc reads CSS selectors and properties in those files. It skips preprocessor
constructs such as mixins and masks JavaScript interpolations.
Parsing or linting errors from the projected CSS are reported to the caller rather than returned as
an empty result. A block comment must close inside the embedded region where it starts; a later
region can't close it. The editor reports an unclosed comment at its original source position.
Hover and navigation can still use records recovered from unaffected regions.

For authoring tools that need partial results, `recoverCssDocsFromSource` returns `entries` and
`diagnostics`. It masks unfinished block comments without shifting source positions. If that leaves
an unclosed block, it omits the affected region and reports both errors. Check `diagnostics` before
using the entries: they may be incomplete. Other parsing failures still throw. The existing
`parseCssDocsFromSource` and `lintCssDocsFromSource` APIs continue to throw on syntax errors.
The result also provides the recovered `projection` and its `parse` function for tools that need
to build a source-aware index. Unfinished JavaScript doc comments outside CSS templates stay masked
and appear in the recovery diagnostics.

`projectCss` preserves source length and line endings while masking non-CSS text and JavaScript
interpolations, so diagnostics and source spans point back to the host file. For direct calls,
`projectCssWithInterpolations` also reports embedded CSS region ranges in UTF-16 host offsets.
`parseCssDocsFromSource` and `lintCssDocsFromSource` select a host from the filename unless you
specify one. `resolveParser` and `dialectForFilename` from `@cssdoc/dialects` provide parsers for
SCSS and Less; dialect-specific constructs such as mixins and variables don't become model facts.
Standalone JavaScript interpolations in statement positions are blanked so they don't join the
following CSS rule. A dynamic modifier or part class with a stable static prefix becomes a wildcard
family: `.card--size-${size}` becomes `card--size-*`, and `.card__item-${name}` becomes
`card__item-*`. Document those families with `@modifier card--size-*` and `@part .card__item-*`.
For `.card__panel--${variant}`, the static `card__panel` part has the modifier family
`card__panel--*`.
With an attribute modifier convention, `.card[data-variant="${variant}"]` produces the
`[data-variant="*"]` family. Document it with `@modifier [data-variant="*"]`. Only exact
attribute comparisons with a stable attribute name and value prefix produce families;
other interpolated attribute selectors stay unresolved.
Each embedded stylesheet region bounds its own records and `@property` registrations, so another
template or style block doesn't add selectors, declarations, or registration details to a record.
Callers that have already resolved an interpolation to a string can supply its UTF-16 range and
`{ kind: "literal", value }` through `interpolations`. cssdoc uses it for class selectors only
when the reconstructed text is a single valid class; mixed or invalid interpolations remain
conservative families. Declaration values and other interpolated syntax remain unresolved.
For a finite set of possible values, supply `{ kind: "literals", values: [...] }` instead.
cssdoc derives each valid class alternative; if an alternative is invalid, there are multiple
non-singleton ranges in a selector, or expansion would exceed 256 combinations, it keeps the
conservative family instead. This avoids inventing combinations of potentially correlated values.
The default scanner doesn't resolve expression values.
For open JavaScript and TypeScript templates in a workspace with a matching `tsconfig.json`, the
language server can also resolve props-function return types to finite string literal alternatives.
It includes unsaved imported-type edits and keeps the family when the type is broad or contains more
than 256 alternatives. This checker support is specific to the language server; direct APIs still
need a supplied resolver.
For parsing, recovery, and linting, `resolveInterpolations` can receive the host source and scanner
projection and return resolved ranges. Each returned range must exactly match a scanner mask;
conflicting literal values are rejected. The callback runs synchronously and its errors propagate.
Source-based Markdown, HTML, JSON, LLM digest, and TypeDoc emitters also accept this option for
embedded sources. Supply it when parsing source, not alongside parsed entries, a project, or an index.
The optional `@cssdoc/embedded-estree` package provides a conservative resolver for direct uses of
lexical string bindings; callers supply the ESTree program and its parser. Its optional `/babel`
and `/oxc` entry points provide parser adapters for callers without an existing AST. Install the
corresponding parser peer and provide the host filename; parser errors propagate to the caller.
Callers with a parsed ESTree program can also use `withEstreeSelectorContexts` to attach same-file
component references in standalone selector positions to parsed records. Parse the records with a
portable `fileName`, then pass that same source key, the scanner projection, and the program to the
function. Ambiguous templates and record identities stay unresolved. The returned authoring model
can contain private targets; public projection removes contexts that don't resolve to a visible record.
This same-file helper doesn't resolve imports, nested pseudo-class arguments, or composition contents.
For parser-backed JavaScript template discovery, pass `scanJavaScript` from
`@cssdoc/embedded-estree`. Its Babel and Oxc subpaths provide scanners, or an existing ESTree
program and its comment nodes can be supplied directly. Parser errors are reported to the caller.
Project consumers can pass an `embedded` callback to `loadProject` or `createProjectLoader` to
select the scanner and interpolation resolver for each host source. Cached loaders reuse those
results until the source or configuration changes, so callbacks must give stable results for the
same path and source.
With parser-backed template evidence, a complete project also links documented CSS composition
templates across supported relative imports and within a file. Their declared custom properties
appear on the including record with a source-qualified `composedFrom` chain. A local declaration
wins over a composed property; conflicting sources and cyclic composition chains remain unresolved.
Public output omits composed properties if any origin is private, missing, or ambiguous.
When a host contains CSS, SCSS, and Less regions together, cssdoc parses each region with its
declared dialect while preserving source locations.

The output adapters' `resolveModelInput` helper accepts entries or CSS source. Supplied entries take
precedence, including an empty array; source arrays join with newlines. `lang` selects the host and
`dialect` the stylesheet parser. This helper doesn't project private content.

When parser-backed template metadata uniquely identifies a component with a generated base class,
cssdoc collects its root declarations and `&` states without inventing a selector. Its 1.1 model
record omits `className`; consumers of `CssDocEntry` must handle an absent selector and use the
record's identity or host binding instead. An explicit `@selector` still takes precedence.
Composition templates and ambiguous owners don't receive generated-root treatment. The provider
reader continues to accept 1.0 snapshots with their original required selectors.

If JSDoc tooling reads a cssdoc comment above the JavaScript declaration,
move the comment inside the template or allow the cssdoc tags in your JSDoc or TSDoc configuration.
Inside a template, escape backticks in fenced `@example` blocks so they survive extraction.
JavaScript `\n`, `\r`, `\t`, and `\f` escapes outside CSS strings and comments become spaces in
the CSS projection, preserving the host source's offsets and line numbers. Escapes inside strings
and comments remain unchanged.

### Emit docs from SCSS in a Vue file

In `Card.vue`, put the doc comment inside the SCSS block:

<<< ../../../../examples/documentation/reference-project-embedded-css-support/emit-docs-from-scss-in-a-vue-file.vue.txt{vue}

Use `lang: "html"` to extract the style block. cssdoc reads `lang="scss"` on the tag and
selects the SCSS parser. If you move the contents of that block to `card.scss`, use
`dialect: "scss"` for the standalone file.

::: code-group

<<< ../../../../examples/documentation/reference-project-embedded-css-support/emit-docs-from-scss-in-a-vue-file-2.mjs.txt{js} [Vue file]

<<< ../../../../examples/documentation/reference-project-embedded-css-support/emit-docs-from-scss-in-a-vue-file-3.mjs.txt{js} [Standalone SCSS]

:::

Either version writes `generated/css/card.md` with the card's summary.

## Linting

Stylelint needs a custom syntax for the host file. Use `postcss-html` for Vue or HTML style blocks
and `postcss-styled-syntax` for styled templates. Set `customSyntax` for the matching file pattern
in the Stylelint config. Put doc comments inside the styles so the custom syntax passes them to
Stylelint. The [language server](/guide/setup/editor) can also read comments above supported declarations.

### Place comments in styled-components

Put the comment **inside** the template to share it with Stylelint. cssdoc's parser and language
server also recognize the same comment immediately above the declaration.

::: code-group

<<< ../../../../examples/documentation/reference-project-embedded-css-support/place-comments-in-styled-components.tsx.txt{tsx} [Inside the template]

<<< ../../../../examples/documentation/reference-project-embedded-css-support/place-comments-in-styled-components-2.tsx.txt{tsx} [Above the declaration]

:::

With `postcss-styled-syntax` installed, add a matching override to your
[Stylelint config](/guide/setup/linting#add-cssdoc-to-stylelint):

<<< ../../../../examples/documentation/reference-project-embedded-css-support/place-comments-in-styled-components-3.mjs.txt{js}

Stylelint receives the comment inside the template. For the comment above the declaration,
use cssdoc's embedded parser or the language server.

### Check class usage

The language server checks static class names in HTML, JSX, Vue, and Svelte. It can read strings
inside common dynamic bindings, but skips computed class names. See
[class usage checks](/reference/project/lint#class-usage) for linter support.

## Limitations

The default scanner doesn't evaluate JavaScript expressions, computed names, props functions, or
imported values. Dynamic declaration values don't supply inferred custom-property references or
validated CSS values. `cssValueSites` reports custom-property assignments with unresolved values in
`dynamicAssignments` and all declarations with known property names and unresolved values in
`dynamicDeclarations`, without exposing masked values. Interpolations without a stable class prefix
don't produce a class family, so hover and definition can't resolve those selectors without
additional host evidence.
