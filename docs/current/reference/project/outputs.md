# Documentation outputs

Use [Generate documentation](/guide/publish/emitters) for a first build. This page describes input,
visibility, paths, files, and differences between output surfaces.

## Input modes

| Input            | Use                                      | Requirements                                                     |
| ---------------- | ---------------------------------------- | ---------------------------------------------------------------- |
| Resolved project | Cross-file/provider documentation        | Original configuration and lookup contexts retained              |
| Prebuilt index   | Source-aware integrations where accepted | Correct completeness and provenance                              |
| Entry array      | In-memory model processing               | Supply original lookup context for external/inherited references |
| CSS source       | One source, optionally embedded          | Portable sourceKey; lang selects host, dialect selects parser    |

Writers reject conflicting source/project/entries modes. Source-backed publication requires one
portable sourceKey. The low-level resolveModelInput helper can join arrays and gives entries
precedence, including an empty array; that permissive helper contract doesn't override writer
validation. Embedded parse failures propagate; use the explicit recovery API for partial editor data.
A loaded project with errors must be repaired before publication.

## Visibility and links

Collection outputs omit internal records and private content by default. includeInternal selects
internal records; includePrivate bypasses private-content projection. A single-record renderer can
render the passed internal record, but still projects private prose unless explicitly included.
Public annotations render by default; decorators are opt-in where supported.

Use the resolved project for links across files/providers. Public projection retains original
inheritance scopes. Without lookupFor, a single-record renderer shows an unverified link's authored
label or reference, not a target identity. Private targets never become public URLs through severity
changes. Safe record links use destinations/baseHref; provider links use the provider's URL prefix.

## Output matrix

| Surface                    | Pure API                 | Filesystem API        | Result                                                 |
| -------------------------- | ------------------------ | --------------------- | ------------------------------------------------------ |
| Markdown                   | renderEntry, renderIndex | buildCssApi           | Record .md pages, index.md, css-sidebar.json           |
| HTML                       | renderPage, renderIndex  | buildHtml             | Standalone record pages and index, inline CSS          |
| JSON                       | renderJson               | writeJson             | model.json; optional records, index, model.schema.json |
| LLM digest                 | renderLlms               | writeLlms             | Compact llms.txt-style Markdown; populated facets only |
| CEM / tokens / editor data | Format converters        | Corresponding writers | Selected interoperability fields                       |

Markdown and HTML support section ordering and example selection. HTML renders prose and examples
as Markdown with raw HTML escaped. Markdown escapes Vue-sensitive prose and unsafe destinations;
code spans are preserved safely. Digest output escapes authored HTML/interpolation and condenses
selected facets; it isn't a lossless copy of all reference sections. JSON is the model interchange
surface. See [format details](/reference/specification/model-format).

## Destinations and cleanup

Explicit destinations map unambiguous references to portable extensionless slugs. Each segment must
use lowercase letters/digits/hyphens and avoid reserved names. Builds check final paths, case-folded
collisions, and support filenames before writing. Resolve collisions by selecting distinct slugs.
Nested output directories are created as needed. A successful preflight isn't a filesystem transaction;
an I/O failure can still interrupt writes.

Markdown tracks .cssdoc-pages.json, HTML .cssdoc-html-pages.json, and JSON .cssdoc-json-pages.json.
Only previously tracked generated files are removed when no longer produced. Other files remain.
The first build after upgrading cannot identify older untracked generated pages; review those
manually. Turning off JSON per-record/schema options removes previously tracked optional files.

Pass baseHref/destinations consistently to pages, digests, and generators. CEM/custom-data defaults
use relative Markdown links; choose an appropriate published prefix or empty prefix for unlinked
workspace labels when no page destination exists.
