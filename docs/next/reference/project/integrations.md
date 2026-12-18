# Integrations and interchange formats

Integrations adapt the same project/model; they don't define independent parsing or lint rules.
Use the generated package APIs for option types and the guides for first-run tasks.

## TypeDoc

Load @cssdoc/typedoc after typedoc-plugin-markdown and typedoc-vitepress-theme. The plugin uses
cssdocConfig, or the nearest config from the working directory. Its sources select input; omitted
sources enable discovery. Compiled CSS must retain comments. Options:

| Option                 | Default                 | Meaning                               |
| ---------------------- | ----------------------- | ------------------------------------- |
| cssdocConfig           | Nearest project config  | Config path                           |
| cssdocOut              | css                     | Output subdirectory                   |
| cssdocLabel            | CSS                     | Sidebar group label                   |
| cssdocBaseHref         | cssdocOut followed by / | Published CSS URL prefix              |
| cssdocGlobalPrecedence | Config value or base    | Global/local modifier conflict policy |

Programmatic emitCssApi accepts a project or keyed CSS source and Markdown render hooks. Explicit
options override config-derived defaults; preserve the same URLs when merging the sidebar. The
plugin validates existing sidebar nodes before merging and reports malformed data. Render options
must be forwarded to the Markdown builder, including annotations, destinations, and marker classes.

## Generator mappings

| Generator           | Included                                                                | Important limitations                                                                               |
| ------------------- | ----------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| CEM 2.1.0           | Record declarations, registered properties, shadow parts, custom states | Class parts/native pseudo-classes aren't CEM parts/states; output doesn't implement a web component |
| DTCG                | Declared properties grouped by record, value/type/description           | Consumed properties aren't definitions; dotted/duplicate group names fail                           |
| VS Code custom data | Declared CSS properties; base/modifier class values                     | Separate CSS/HTML custom-data files; not the complete cssdoc model                                  |

DTCG strips leading -- from token keys. InitialValue supplies $value; absence produces an empty
string. Color, length/length-percentage, time, number/integer/percentage/angle map to supported
color/dimension/duration/number types; other syntax omits $type. Inline documentation links render
as labels, while literal code stays literal. Check the receiving pipeline's value expectations.

CEM and VS Code data accept baseHref and destinations. Defaults point to relative .md pages;
provider links retain configured base URLs. Pass a project for source-aware privacy and inherited
links. Writers create parent directories and replace their selected output files.

## Linter and editor adapters

Stylelint checks CSS documentation. ESLint supplies CSS doc-errors/doc-warnings and class-usage
checks; its JSX usage visitor can run through oxlint's JS plugin bridge. HTML and CSS visitors need
the corresponding ESLint language/parser or Stylelint host. Host severity translation differs:
ESLint's class-usage rule assigns one configured host severity to emitted usage reports.

Use compatible peer majors from each package manifest: TypeDoc 0.28, Stylelint 18, ESLint 10,
@eslint/css 2, and the supported @html-eslint/parser 0.69 range. Install the host parser separately
where the integration requires it. CodeMirror integrations use CodeMirror 6 peers.
See [lint setup](/guide/setup/linting), [editor setup](/guide/setup/editor),
and [syntax highlighting](/reference/project/syntax-highlighting).
