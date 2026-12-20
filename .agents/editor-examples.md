# Exploring the VS Code development examples

The [editor playground](../servers/vscode/examples/) exercises cssdoc's author-side and
consumer-side language features. It isn't included in the published extension.

## Start the development host

Open the `servers/vscode` project and press **F5**, selecting **Run cssdoc extension**. The launch
configuration builds the extension and opens the examples in a new Extension Development Host.
The playground is intended to open without warnings. Follow the inline `TRY` notes, make one
change at a time, and restore the example after checking the result.

## Choose an example

| File                                                                                                  | Focus                                                                          |
| ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| [components.css](../servers/vscode/examples/components.css)                                           | BEM components, part modifiers and pseudos, deprecated variants, and structure |
| [multi-example.ts](../servers/vscode/examples/multi-example.ts)                                       | Labeled examples and per-output example filtering                              |
| [rscss-convention.ts](../servers/vscode/examples/rscss/rscss-convention.ts)                           | Chained modifiers and property/value conventions                               |
| [interpolation.ts](../servers/vscode/examples/interpolation.ts)                                       | Dynamic modifier and part families, with HTML usage                            |
| [styles.ts](../servers/vscode/examples/styles.ts)                                                     | Tagged-template CSS and inline references                                      |
| [switch.ts](../servers/vscode/examples/switch.ts)                                                     | Shadow parts, custom states, and component examples                            |
| [index.html](../servers/vscode/examples/index.html) and [App.jsx](../servers/vscode/examples/App.jsx) | Consumer class completion, navigation, and diagnostics                         |
| [styleguide.md](../servers/vscode/examples/styleguide.md)                                             | Documentation and fenced CSS                                                   |
| [cssdoc.jsonc](../servers/vscode/examples/cssdoc.jsonc)                                               | Project configuration and annotated settings                                   |

Use the examples themselves for copyable syntax. The
[authoring guide](../docs/next/guide/write/authoring.md),
[variants and states guide](../docs/next/guide/write/variants-and-states.md), and
[examples guide](../docs/next/guide/write/examples-and-remarks.md) own the user-facing explanations.

## Exercise language features

- Type `@` on a new doc-comment line to inspect tag completions. A record tag belongs on the second
  line of its block. Try modifier and shadow-part completions against the surrounding CSS.
- Hover a component class, modifier, custom property, or inline reference. Compare the full
  component card with the focused documentation for one surface.
- In HTML or JSX, complete a modifier after the base class and use **Go to Definition** to reach
  its CSS selector. Try an unknown modifier to inspect the diagnostic.
- Use a deprecated variant such as `button--ghost` to inspect its replacement quick fix. Check the
  authored canonical link before expecting a replacement action.
- Remove a record's summary, a surface description, or an example's prose to exercise
  `missing-summary`, `undocumented-surface`, and `empty-prose`. Point a structure selector at an
  undefined member to exercise `structure-unknown-selector`.

The [lint reference](../docs/next/reference/project/lint.md) owns rule behavior; don't duplicate
the rule catalog here.

## Explore configuration

The annotated example config includes tag definitions, modifier conventions, rule severity, and
`render.exampleFilters`. Change labels for one output surface to compare its examples with another.
Labels use lowercase kebab-case; unlabeled examples are supported too.

The RSCSS example uses its adjacent config, independently of the root BEM config. Chained selectors
can contribute more than one modifier, and property/value splitting changes their presentation rather
than their source.

For complete settings and supported hosts, use the
[configuration reference](../docs/next/reference/project/config.md),
[embedded CSS reference](../docs/next/reference/project/embedded-css-support.md), and
[language server reference](../docs/next/reference/project/language-server.md).
Only `/**` blocks are record candidates; plain `TRY` comments don't become documentation records.
