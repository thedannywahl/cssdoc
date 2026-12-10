# References and links

References identify documentation records and their typed surfaces. A bare name works only when
it selects one record in the available scope. Use qualifiers to distinguish otherwise identical names.

## Reference forms

| Form                                               | Target                                                       |
| -------------------------------------------------- | ------------------------------------------------------------ |
| `button`                                           | Unique record named button                                   |
| `component:button`                                 | Component record, excluding same-name utilities/declarations |
| `source("src/button.css")::component:button`       | Record in a portable workspace source                        |
| `provider(ui)::component:button`                   | Record in configured provider `ui`                           |
| `provider(ui, "src/button.css")::component:button` | Record in one provider source                                |
| `component:button#modifier(.button--quiet)`        | Typed surface on the record                                  |
| `url("https://example.com")`                       | External destination, for inline links                       |

Use `{@link TARGET}` or `{@link TARGET | Label}` in prose. Labels must be nonempty plain text;
escape literal backslashes, pipes, and closing braces. The first unescaped top-level pipe starts
the label. External destinations are JSON-quoted and limited to absolute HTTP, HTTPS, or mailto
URLs after decoding. Unsafe links report a diagnostic and aren't rendered as active destinations.

Member kinds are `modifier`, `part`, `wrapper`, `state`, `pseudo-element`, `csspart`, `slot`,
`property`, `token`, `function`, `keyframes`, `layer`, `media`, `supports`, `container`, and `scope`.
CSS subjects are parsed, not split at commas inside functions or strings. Matching normalizes
insignificant CSS spelling while preserving meaningful case, token types, and order.
Member links currently lead to the owning record's page.

## Permitted targets

| Use                                | Target restriction                                           |
| ---------------------------------- | ------------------------------------------------------------ |
| `@extends`, `@memberOf`, `@member` | Record reference, not a typed member or URL                  |
| `@related`                         | Related record                                               |
| `@affects`                         | Source modifier followed by target record/surface references |
| `{@for}`                           | Local CSS-backed modifier for deprecation/alias guidance     |
| `{@link}`                          | Supported record/member reference or safe external URL       |

For example, the effect header is
`@affects modifier(.table--stacked) -> component:table-cell#pseudo-element(::before) - Adds a label.`
Separate targets with top-level commas; they share prose and metadata. Repeat the block when those differ.
The source modifier must be CSS-backed in the current record, but an authored effect doesn't require
a connecting CSS selector between endpoints.

An inline prose link never creates an alias, membership, or modifier relationship.

## Outcomes

| Outcome     | Meaning                                    | Next action                                   |
| ----------- | ------------------------------------------ | --------------------------------------------- |
| Resolved    | One supported target is established        | Render a link using its destination           |
| Missing     | A complete scope establishes no match      | Correct the target or selected sources        |
| Ambiguous   | More than one valid candidate remains      | Add kind/source/provider/member qualification |
| Unavailable | Required evidence is absent or unsupported | Fix loading or supply source-backed context   |

An unavailable provider/source isn't proof that its target is missing. An unknown provider ID is
distinct from a configured provider whose loading failed. Model-only indexes cannot establish all
CSS occurrence matches; selector, named, and conditional member resolvers need complete occurrence
evidence where their contracts require it. Unsupported comparison syntax can remain unavailable.

## Identity and public output

Source keys use `/` separators and are relative to the governing config directory. Source-qualified
references JSON-decode keys before validating them. Absolute paths, backslashes, empty or dot
segments, traversal, and controls aren't portable keys. Caller-assigned `@virtual/` keys support
stdin/generated/outside-project sources. Unkeyed inputs can be parsed in memory but cannot supply
publishable source-qualified identities.

Load a project for cross-file/provider links. Inherited prose retains its original author's lookup
scope. Single-record renderers without that scope use an unlinked authored label or `reference`.
Public projection removes private target identities even when related diagnostics are disabled.
See [sources and providers](/reference/project/sources-and-providers),
[outputs](/reference/project/outputs), and the
[formal grammar](/reference/specification/grammar).
