# @cssdoc/embedded-estree

Resolve supported embedded CSS interpolations using an ESTree program supplied by the caller.
The program must come from the same source passed to the resolver and use UTF-16 offsets. The
base entry point doesn't choose or load a JavaScript parser.

Pass a program to `createEstreeInterpolationResolver(program)` and supply the returned resolver as
the `resolveInterpolations` option when parsing embedded source.

The resolver recognizes lexical string literals and interpolation-free template literals.
It leaves bindings dynamic when it finds a possible write, shadowing declaration, or dynamic scope.
`findEstreeTemplateSymbols` reports named, scanner-recognized `styled` and `css` template bindings,
their source ranges, and their module export names, including aliases and `default`. These syntactic
facts don't link records, establish that a binding is unchanged, or evaluate JavaScript.
`findEstreeImportReferences` identifies direct interpolations of unambiguous named or default
value imports. It reports the authored module specifier and imported name without resolving it.
`findEstreeLocalReferences` connects unambiguous direct interpolations to named templates in the
same file. It reports template bindings, not linked documentation records.
`findEstreeRecordOwners` associates records parsed from the same source with named host templates
without changing the records or their visibility.
`withEstreeRecordMetadata` attaches binding names, kinds, and module export names only for templates
with a single documented record; ambiguous templates remain unannotated.
`findEstreeRecordExports` identifies exported names for uniquely documented, unambiguous templates;
it retains private records and omits bindings that may have changed.
`findEstreeRecordImports` associates direct imported interpolations with their documented owners
without resolving the module or CSS context.
`findEstreeSelectorImports` narrows those imports to complete top-level selector nodes.
`findEstreeRecordReferences` links local interpolations only when both templates have exactly one
record. These authoring-side links still require CSS-context analysis and visibility projection.
`findEstreeSelectorReferences` narrows those links to complete top-level selector nodes; it doesn't
project private records or interpret nested pseudo-class arguments.
`withEstreeSelectorContexts` attaches same-file component contexts to the authoring model when all
records share a portable source key. Project the model before publishing it.

For callers that don't already have an AST, the optional `@cssdoc/embedded-estree/babel` and
`@cssdoc/embedded-estree/oxc` subpaths parse the host source when the resolver runs. Install the
corresponding optional peer, `@babel/parser` or `oxc-parser`, and pass the host filename so the
adapter can select its syntax:

For example, `createOxcInterpolationResolver("component.tsx")` returns an Oxc-backed resolver.

For parser-backed template discovery, pass the program and the parser's comment nodes to
`createEstreeJavaScriptScanner(program, comments)`, then pass the returned function as
`scanJavaScript` to an embedded-source API. Babel and Oxc also provide
`createBabelJavaScriptScanner(filename)` and `createOxcJavaScriptScanner(filename)`. Scanner
adapters cache their most recent source and throw on host syntax errors. When supplied, the
scanner selects JavaScript templates only, including when host detection is otherwise automatic;
it doesn't scan HTML or Markdown. The lexer remains the default when no scanner is supplied.
Use `createBabelEmbeddedOptions(filename)` or `createOxcEmbeddedOptions(filename)` to share one
parsed source between scanning, interpolation resolution, and `getProgram(source)` for host analysis.
Their `analyzeTemplates` callback derives selector imports and documented exports for project linking
without parsing the host source again.
`applyLocalSelectorContexts` attaches same-file selector references to source records.
`applyTemplateMetadata` attaches the same unambiguous binding metadata in project loaders and
direct JavaScript source parsing, including emitter inputs.
`findEstreeUndocumentedSelectorReferences` reports same-file selector uses whose unambiguous
component-template targets have no associated record. It doesn't infer import targets.
Node hosts can use `createNodeEmbeddedOptionsLoader()` from `@cssdoc/embedded-estree/node` to
choose Oxc, falling back to Babel only if Oxc's native binding can't load. Install both peers.

Parsing errors are thrown rather than treated as unresolved interpolations. The base entry point
remains parser-independent.

<!-- cssdoc-docs-link -->

[API Reference](https://cssdoc.dev/next/api/packages/@cssdoc/embedded-estree/)
