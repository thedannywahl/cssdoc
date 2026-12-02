# Index and provider APIs

A queryable semantic index over the [`@cssdoc/core`](/reference/@cssdoc/core/) model — the shared data layer every
cssdoc linter and the language server query. It adds the two cross-cutting concerns those tools need:

- a host-agnostic **`Usage`** abstraction (`ClassUsage`, `PropertyUsage`) so HTML, JSX, template
  literals, and CSS selectors all feed the same providers; and
- optional **source spans**, built in a dedicated PostCSS pass (so `@cssdoc/core` stays position-free),
  powering diagnostics locations, hover ranges, and go-to-definition.

## Usage

```ts
import { createIndex } from "@cssdoc/index";

const index = createIndex(css, { file: "components.css" });
index.componentForClass(".button"); // → the button record
index.isModifier(".button", "-color-x"); // → boolean
index.deprecationOf(".button", "-old"); // → { canonical } | undefined
index.location("button", "modifier:-color-secondary"); // → { file, span } | undefined
```

`createIndex(css)` includes spans; `indexFromEntries(entries)` builds a lookup-only index from a model
snapshot (`index.toManifest()`), without spans.
Record boundaries follow the core parser: ordinary block comments don't open records.

`sourcePositionAt(text, offset, base)` maps a UTF-16 offset in source-preserved text to its original
one-based line and column. The index and providers share its LF, CRLF, and CR handling.

`resolveRecordReference` resolves the record portion of a parsed reference across explicitly
provided workspace or provider indexes. Supply each source's portable key and scope completeness;
the result distinguishes missing, ambiguous, and unavailable lookups without selecting the last
duplicate. Member resolution is separate and isn't implemented by this function.
Source-qualified lookups are unavailable if an otherwise matching input has no source key.

`resolveNamedMemberReference` additionally resolves `csspart`, `slot`, `property`, `token`,
`function`, `keyframes`, and `layer` members using CSS-parsed identifiers. Set a source's
`membersComplete` only when every occurrence is available. If the model collapses duplicates,
provide a `namedMemberOccurrences` map keyed by the source index's `RecordInfo` objects; include an
empty list for records with no named surfaces. Each occurrence may carry its source span. A missing
map entry or an incomplete source produces an unavailable result.

`resolveSelectorMemberReference` resolves `modifier`, `part`, `wrapper`, `state`, and
`pseudo-element` subjects against explicit `selectorMemberOccurrences`. Set
`selectorMembersComplete` only when that map preserves every selector occurrence for the source.
Namespaced type selectors and unsupported CSS parser forms produce an unavailable result. Neither
resolver collects those named or selector occurrences automatically.

`resolveScopeMemberReference` uses CSS `@scope` occurrences collected from a record's owned rules,
including nested scopes and source spans. Model-only indexes and indexes built with a custom dialect
parser return unavailable for scope members. Unsupported selector syntax also returns unavailable.
`resolveMediaMemberReference` and `resolveContainerMemberReference` similarly use source-backed
query occurrences and compare CSS numbers without losing decimal precision. Container names retain
their case. They return unavailable when a numeric spelling changes the token's integer type.
Container `style()` declarations support exact values; comparisons involving different opaque
values return unavailable. Unsupported query syntax the CSS parser can't represent also returns
unavailable.
`resolveSupportsMemberReference` uses source-backed supports occurrences for declaration conditions
and supported `selector()` functions.
It preserves value case and integer token types where CSS interpretation may differ, returning
unavailable when those differences could affect a match. Unsupported functions or selector forms and
custom-property values also return unavailable.

`projectPrivateLinksInLookup` projects links using the prose's original reference lookup.
It preserves labels as literal fragments and reports unavailable targets; callers must handle that
result before publishing. `projectPublicModel` applies the projection to model prose; missing,
ambiguous, and unavailable references become literal labels. Its returned strings are plain model text, not Markdown-safe
rendering: retain and escape literal fragments separately when rendering Markdown or HTML.

`projectPublicSnapshot` wraps that projection for a closed model snapshot. It retains private
targets in the default lookup, supports a renderer's `literalText` encoding, and bypasses projection
only when `includePrivate` is requested. Supply `lookupFor` when the snapshot isn't the complete
original scope. Markdown, HTML, and the LLM digest share this helper.
All public emitters project private content by default.

`resolveSnapshotProseLinks` attaches authoring link resolutions to an unresolved closed snapshot
without removing private content. It retains already-resolved records and accepts `lookupFor` for
prose whose original scope differs from the snapshot.

`renderReference` maps a projected structured link to a safe record-page or URL destination using
the consumer's output slugs and provider prefixes. It returns a plain label when the destination
is unavailable or unsafe. Renderers must escape the returned label and URL for their output format.
Member references currently link to their owning record's page.

The Node-only `@cssdoc/index/output` entry exports `preflightOutputDestinations` for filesystem
emitters. It checks paths and collisions without creating or changing output files; the main index
entry remains host-agnostic.

## Providers and lint

`@cssdoc/providers` supplies host-agnostic diagnostics, completions, hover, and definitions over the
index. Its `highlightDocComment` export in `@cssdoc/providers/highlighting` reports source-mapped
tags, header arguments, dividers, inline tags, and protected code, as well as Markdown constructs in
Markdown-mode prose. Structure and directive tokens use the shared CSS tokenizer.

`hoverForClass` accepts a reference render context to choose destinations and provider prefixes.
Pass the project's `lookupFor` for inherited prose, and choose `view: "author"` to include
internal records and labeled private guidance. Public view omits private content.

`@cssdoc/lint-core` adapts these providers for standalone linting. Hosts with a loaded config can
call `lintOptionsForFile(config, path, hostOptions)` to apply file overrides before host options.
Editors holding source and sibling indexes can use `lintIndexedCssDocs` with resolved policy.
