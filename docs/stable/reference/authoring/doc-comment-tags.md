# Doc-comment tags

For a worked example, see [Document a component](/guide/write/authoring).

A cssdoc comment is a `/** … */` block above a record's CSS. The vocabulary is modeled on TSDoc's
Block / Modifier / Inline kinds, plus a **record** kind that opens a documented record. It adopts the
Custom Elements Manifest names (`@csspart`, `@cssstate`) where they exist.

Unknown and disabled tags are retained for authoring diagnostics without being interpreted as
standard tags. See the [formal grammar](/reference/specification/grammar) for the productions that define
doc-comment syntax.

You can write these comments in a plain `.css` file or in CSS embedded in a host file — a tagged
template, a `<style>` block, or a Markdown fence. See [Embedded CSS](/guide/write/embedded-css).

## Tag semantics

Tags generally follow the same semantic structure regardless of the tag type, in an effort to keep it easy
for authors to use:

```text
@<tagname> [arguments] [{params}] [- prose]
```

Individual tags carry rules about what arguments they support and which params are available as well as whether prose is required or not.

```css
/**
 * @component button
 * @element button, a - Links can look like buttons.
 * @modifier .button--quiet - The secondary button style, after a primary button.
 * @part .glyph {@as icon} - the painted glyph inside the button.
 * @remarks todo {@private} - This still needs an accessibility check.
 */
```

## Tag index

| Look up                                                                 | Tags and topics                                                                |
| ----------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| [Record tags](#record-tags)                                             | `@component`, `@name`, `@utility`, `@declaration`                              |
| [Prose tags](#prose-tags)                                               | Record-header descriptions, `@remarks`, `@example`, and record metadata        |
| [CSS surface tags](#the-css-surface)                                    | `@modifier`, `@part`, `@csspart`, `@cssstate`, `@property`, `@token`, and more |
| [Example labels](#example-labels)                                       | `@example docs, demo - …`                                                      |
| [Allowed HTML elements](#allowed-html-elements)                         | `@element`                                                                     |
| [Declaring individual members](#declaring-individual-members)           | `@member`                                                                      |
| [Modifier annotations](#modifier-annotations)                           | Scoped modifier metadata and `@affects`                                        |
| [Comment formatting](#multi-line-tag-descriptions)                      | Multi-line tag descriptions and Markdown                                       |
| [Inline CSS comments](#inline-comments)                                 | Member descriptions and `@todo`                                                |
| [Release stage and visibility](#release-stage-and-visibility)           | `@stage`, `{@private}`                                                         |
| [Annotations and refs](#annotations-and-refs)                           | `@annotation`, `@ref`                                                          |
| [Object-model decorators](#object-model-decorators)                     | `@sealed`, `@frozen`, `@preventExtensions`, `@readonly`                        |
| [Inline tags](#inline-tags)                                             | `{@link}`, scoped metadata                                                     |
| [Selectors and structure](/reference/authoring/selectors-and-structure) | `@selector`, `@structure`, `@variant`, `@wrapper`, and worked examples         |

## Record tags

One of these opens a record and picks its kind. The required `<id>` is the stable, human-readable
name used for references and generated page names; it is not the CSS selector. `@selector` separately
declares a non-class base selector when inference is insufficient. `@name` is an alias for
`@component`.

| Tag                              | Kind          |
| -------------------------------- | ------------- |
| `@component <id>` / `@name <id>` | `component`   |
| `@utility <id>`                  | `utility`     |
| `@declaration <id>`              | `declaration` |

Record kinds label the documented surface; they don't change the CSS or limit the record-level
vocabulary. Remarks such as `@remarks todo` can be used on any record. Surface tags such as `@part` and
`@modifier` describe matching selectors, while `@property` annotates a declared custom property and `@token` describes consumption. Use `@structure` when the record describes an element composition.

<<< ../../../../examples/record-kinds/records.css#records{css}

`@utility` is a reader-facing classification for single-purpose classes.
`@declaration` groups registered-property or custom-function declarations.

## Prose tags

| Tag                                      | Meaning                                                                                                                                                     |
| ---------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `@component <id> - <text>`               | Optional record introduction; also applies to the other record tags.                                                                                        |
| `@remarks [kind] - <text>`               | Repeatable extended description; optional kinds include `usage`, `compat`, `a11y`, and `todo`.                                                              |
| `@remarks [kind] {@private} - <text>`    | Private prose omitted from public output.                                                                                                                   |
| `@selector <selector>`                   | The record's base CSS selector when it isn't inferred from a plain class: an attribute selector, an ID, a compound selector, or `:host`/`:host-context(…)`. |
| `@stage <value>`                         | Release maturity: `alpha`, `beta`, `experimental`, or `stable` by default; config can add or remove stages.                                                 |
| `{@private}`                             | Marks a record as internal when placed in its header; public emitters omit it by default.                                                                   |
| `@since <version>`                       | Version introduced.                                                                                                                                         |
| `@group <name>`                          | Documentation grouping.                                                                                                                                     |
| `@example [labels] - <markdown>`         | An example with optional comma-separated labels and authored Markdown.                                                                                      |
| `@remarks see - <text>`                  | Cross-reference guidance; use `{@link …}` to link a target.                                                                                                 |
| `@deprecated [<replacement>] [- <text>]` | Marks the record deprecated, with an optional replacement reference and guidance.                                                                           |
| `@remarks todo - <text>`                 | A private to-do by default; `/* @todo … */` is also recognized.                                                                                             |

Use `-` or `—` before prose, even when the tag has no subject. Metadata belongs before the
divider; text after it is prose.

Full core interprets prose as Markdown by default. Configure `plain` or `auto` when needed; the
lite parser always uses plain prose. Backticked code protects literal inline syntax.

### Example labels

To label an example for different consumers, write `@example docs, demo -` on the tag line
and start the body after the divider or on the next line. Labels are lowercase letters and digits, with hyphens
between segments (for example, `a11y-fixture`). You can reuse a label on multiple examples. Labels
don't change the example's heading and aren't rendered as part of the example, but they are visible
in the JSON model.

Add `{@private}` before the divider to omit an example and its labels from public output. JSON,
Markdown, and HTML output can include private examples explicitly with `includePrivate`.

In the JSON model, each example is an object containing `text` and optional `labels`,
`private`, `prose`, and `inheritedFrom` fields. Labels and privacy travel with their example
when documentation is inherited.

Kinded remarks live in structured `prose` bodies, with remarkKind and privacy/origin metadata.
The tokenProse collection contains text items; removed see/compat model fields aren't restored.
Single-value inherited prose records its origin in inheritedFields. See
[prose and examples](/reference/authoring/prose-and-examples) for modes, kinds, and visibility.

See [example filtering](/reference/project/config#example-filtering) to choose which labels appear
in Markdown, HTML, or editor hovers.

## The CSS surface

Most of these are **derived from the CSS** — the tag only adds prose. cssdoc reads the selectors and
at-rules; you don't have to list what's already there.

Document each part or modifier separately; a standalone `:is()` selector isn't a single subject.
Functional selectors can still appear within a complex part selector.

The `@modifier` example below uses the default **BEM** convention (`.base--x`). cssdoc supports other
modifier conventions — see [modifier and state conventions](/reference/project/config#modifierconvention).

For a CSS-backed BEM part modifier, use its full selector, such as
`@modifier .card__body--compact — Compact body.` cssdoc attaches the description to the part's
modifier. You can also use `{@as name}`, `{@interaction}`, and `{@deprecated}`; the tag doesn't
create a modifier without a matching selector in CSS. `{@alias ...}` and `{@replacement ...}`
can refer to uniquely identified CSS-backed part modifiers.

For chained and attribute conventions, cssdoc also discovers modifiers on a uniquely identified
part's selector compound. Qualify an annotation with the part's documentation name or selector, for
example `@modifier body.-compact — Compact body.` or
`@modifier .card__body[data-size="compact"] — Compact body.` The part and modifier must both be
backed by CSS; ambiguous owners aren't assigned. You can also use the qualified subject as an
`@affects` source, such as `modifier(body.-compact)`. Editor hovers show the modifier's effects,
relationship metadata, and targeted guidance.

| Tag                                                    | Documents                                                                 | Derived from             |
| ------------------------------------------------------ | ------------------------------------------------------------------------- | ------------------------ |
| `@modifier <x> — <desc>`                               | A modifier on the base class (class / bare name)                          | modifier selectors       |
| `@modifier [attr="val"] — <desc>`                      | An attribute-selector modifier; key is the inner attribute expression     | modifier selectors       |
| `@modifier #id — <desc>`                               | An ID-selector modifier; name derived by stripping `#`                    | CSS selectors            |
| `@modifier <sel> {@as name} — <desc>`                  | Override the documentation name of an existing modifier                   | modifier selectors       |
| `@part .<x> — <desc>`                                  | A class-based sub-element part                                            | scoped child selectors   |
| `@part [attr="val"] — <desc>`                          | An attribute-selector part; name derived as the first attribute key       | CSS selectors            |
| `@part #id — <desc>`                                   | An ID-selector part; name derived by stripping `#`                        | CSS selectors            |
| `@part :host — <desc>`                                 | The shadow host itself as a documented part                               | CSS selectors            |
| `@part <sel> {@as name} — <desc>`                      | Override the documentation name of an existing part                       | CSS selectors            |
| `@csspart <x> — <desc>`                                | A shadow-DOM exposed part (`::part(x)`)                                   | `::part(x)` selectors    |
| `@pseudo ::<x> — <desc>`                               | A native pseudo-element (`::before`, `::marker`, …)                       | `::x` selectors          |
| `@pseudo <part>::<x> [{@as name}] — <desc>`            | A native pseudo-element on a CSS-backed part                              | part and `::x` selectors |
| `@cssstate <x> — <desc>`                               | A custom `:state(x)` state                                                | `:state(x)` selectors    |
| `@cssstate :<x> — <desc>`                              | A native pseudo-class state (`:disabled`)                                 | pseudo-class selectors   |
| `@cssstate [attr="val"] — <desc>`                      | An attribute-reflected state (ARIA/data-*, e.g. `[aria-sort="asc"]`)      | attribute selectors      |
| `@cssstate .<x> — <desc>`                              | A state class matching a configured state prefix (`is-busy`, for example) | state-class selectors    |
| `@cssstate <part>:<x> — <desc>`                        | A recognized state on a CSS-backed part                                   | part and state selectors |
| `@slot <x> — <desc>`                                   | A named slot                                                              | authored (CEM)           |
| `@property [--]<x> [{@syntax <syntax>}] — <desc>`      | A registered custom property; CSS escapes normalize to its canonical name | `@property` at-rules     |
| `@token [--<x>[, --<y>…]] — <desc>`                    | Descriptions for consumed design tokens                                   | `var(--x)` usages        |
| `@token — <desc>`                                      | General token guidance                                                    | authored                 |
| `@function --<x> — <desc>`                             | A CSS custom function                                                     | `@function` at-rules     |
| `@keyframes <x> — <desc>`                              | An exposed animation                                                      | `@keyframes` at-rules    |
| `@layer <x> — <desc>`                                  | A cascade layer                                                           | `@layer` at-rules        |
| `@scope [<prelude>] — <desc>`                          | A CSS scope enclosing the component's rules                               | `@scope` at-rules        |
| `@container` / `@supports` / `@media <query> — <desc>` | A conditional block                                                       | those at-rules           |
| `@remarks a11y - <text>`                               | Accessibility guidance                                                    | authored                 |
| `@structure`                                           | A nested-CSS element tree                                                 | authored                 |
| `@wrapper .<x> — <desc>`                               | Prose for a class-selector wrapper node in `@structure`                   | authored                 |
| `@wrapper [attr="val"] — <desc>`                       | Prose for an attribute-selector wrapper node; name is the attr key        | authored                 |
| `@wrapper #id — <desc>`                                | Prose for an ID-selector wrapper node                                     | authored                 |
| `@wrapper :host — <desc>`                              | Prose for a `:host` wrapper node                                          | authored                 |
| `@wrapper <sel> {@as name} — <desc>`                   | Override the documentation name of a wrapper node                         | structure and CSS        |
| `@property --x {@initial value} — <desc>`              | Annotate a registration's initial value                                   | `@property` at-rules     |
| `@remarks usage - <text>`                              | How to include the stylesheet / use the component                         | authored                 |
| `@remarks compat - <text>`                             | A browser-support / feature-compatibility note                            | authored                 |
| `@related <name> — <desc>`                             | A related component cross-reference                                       | authored                 |
| `@extends <name>`                                      | Inherits prose from another record                                        | authored                 |
| `@memberOf <name> {@restricted}`                       | Declares this record a member of `<name>`'s family, restricted to it      | authored                 |
| `@member <name>, <name>, …`                            | Declares one or more members from the parent's side                       | authored                 |

`@csspart`, `@pseudo`, `@cssstate`, `@function`, `@keyframes`, `@layer`, and `@scope`
add prose to surfaces found in CSS; they don't create model entries. `@property` adds property
documentation to the record and merges it with matching CSS `@property` registrations. Registered
`@property` definitions without an authored `@property` description are reported as undocumented
surfaces. A `@cssstate` subject must be a custom state name, pseudo-class, state-prefixed class, or
ARIA/data-state attribute selector that matches a selector in the record. Invalid subjects and valid
subjects with no match are reported separately. `@container`, `@supports`, and
`@media` likewise annotates matching CSS condition occurrences. A tag without a matching
CSS surface reports `surface-not-found`, while an AST-derived surface without authored prose reports
`undocumented-surface`.

Repeated CSS-equivalent condition occurrences share their authored description. Indeterminate
condition identities still leave prose unattached; named containers remain distinct.

Root states and pseudo-elements belong to the selected root compound, including type-selector roots
and root-preserving nesting. A descendant's `:disabled` or `::before` doesn't become a root surface.
Native pseudo-elements on CSS-backed parts are stored on their owning part and can be documented
with a qualified `@pseudo` subject.
Relational arguments such as `:has(button:checked)` don't declare root states either.
An explicit root such as `.list > li` retains its surfaces when the ancestor gains a modifier,
including through a matching `@scope`; it doesn't inherit that ancestor's modifiers.
Universal roots also own implicit universal selectors such as `::selection`.
Distinct attribute part selectors can use `{@as name}` to avoid a shared derived attribute name;
their prose attaches by selector, not by that shared name.

An explicitly `@global` utility using a chained modifier convention with a nonempty prefix
(such as `rscss`) also owns standalone prefixed class compounds within its record. Repeated
classes used to increase specificity count once. Descendant selectors, nested rules, and
foreign scopes don't acquire this standalone ownership, and bare or attribute conventions
don't infer it.

Property metadata uses `{@syntax "<length>"}`, `{@inherits false}`, and `{@initial 0px}` before
the divider. CSS `@property` descriptors anywhere in the stylesheet take precedence when they
disagree with authored metadata. A bare `{@inherits}` means `true`.

The repeatable `@token` tag annotates the auto-derived "Tokens consumed" list: cssdoc collects every
`var(--*)` a record references, and `@token --x — <desc>` attaches prose to a matching token. A comma-
separated list shares one description. A named token without a matching `var()` reference is diagnosed
and doesn't add a token to the list. Use unqualified `@token — <desc>` for general guidance. Emitters
resolve each token's type and value separately — see the markdown emitter's `resolveToken` hook.

## Allowed HTML elements

Use `@element` to declare which HTML elements may carry a component's class. For example, the
`notice-dismiss` class below can be used on a `<button>`:

<<< ../../../../examples/documentation/reference-authoring-doc-comment-tags/allowed-html-elements.css{css}

A class usage check reports [`disallowed-element`](/reference/project/lint#disallowed-element) for a
`<div class="notice-dismiss">`. List several elements with commas, or use `any` to allow all
known HTML elements. Prefix an element or group with `!` to exclude it. Attach a named profile with
`{@profile compact}`, as in `@element button, a {@profile compact} - Compact controls.`
The legacy `@element compact: button` form isn't supported; the source migrator reports it for review.
See [ElementTag](/reference/specification/grammar#production-elementtag) for the formal syntax.

## Declaring individual members

Use repeatable `@member` tags on a parent to declare members. A comma-separated list shares the
same restriction. `{@restricted}` marks the relationship as usable only inside that
parent; it doesn't hide the member or its documentation. A child can declare the same relationship with
`@memberOf <parent> {@restricted}`. Both tags accept record references, including dotted names and
kind or source qualifiers, followed by optional prose after a divider.
See [family membership](/reference/authoring/selectors-and-structure#declaring-family-membership-with-memberof)
for the relationship rules and [MemberTag](/reference/specification/grammar#production-membertag) for the syntax.

<<< ../../../../examples/documentation/reference-authoring-doc-comment-tags/declaring-individual-members.css{css}

## Modifier annotations

Add scoped metadata before the prose divider. Use `{@alias ...}` for a semantic relationship
between two CSS-backed modifiers:

<<< ../../../../examples/documentation/reference-authoring-doc-comment-tags/modifier-annotations.css{css}

cssdoc records `button--subtle` as an alias of `button--quiet`. Use
[`{@deprecated}`](/reference/authoring/selectors-and-structure#deprecating-a-modifier) to mark a deprecated
modifier, [`{@interaction}`](/reference/authoring/selectors-and-structure#documenting-a-js-interaction-hook)
for a script-toggled hook, and
[`@affects`](/reference/authoring/selectors-and-structure#documenting-a-modifier-s-effect-on-a-descendant-record)
to describe an effect on another record. `{@global}` marks a modifier for use across records.
`{@as name}` changes a documentation name instead of creating an alias relationship.
See [ModifierTag](/reference/specification/grammar#production-modifiertag) for the grammar and
[global precedence](/reference/project/config#globalprecedence) for conflicts with local modifiers.

Keep the modifier's general description on `@modifier`. Add repeatable, targeted guidance as a
remark when a deprecation or alias needs a separate note:

<<< ../../../../examples/documentation/reference-authoring-doc-comment-tags/modifier-annotations-2.css{css}

`{@for ...}` is valid on `deprecation` and `alias` remark headers. Its selector must identify one
CSS-backed modifier in the current record, and that modifier must have the corresponding relationship
metadata. For a part modifier, use an owner-qualified subject such as `{@for body.-compact}` when
the modifier selector alone is ambiguous. An untargeted `@remarks deprecation` or `@remarks alias`
remains record-level. Deprecated part modifiers need a replacement, a note, or deprecation guidance
targeted to that modifier, just like root modifiers.

## Multi-line tag descriptions

Continue prose on following lines inside the same block. Full core interprets Markdown by default;
lite uses plain prose. Mode selection and code boundaries determine formatting, rather than a
heuristic that joins every line without visible Markdown. Dividers in CSS subjects must be outside
strings, brackets, and functions. See [prose interpretation](/reference/authoring/prose-and-examples).

<span id="wrapping-long-descriptions"></span>
<span id="preserving-markdown-structure"></span>
<span id="allowed-continuation-patterns"></span>

For examples, labels, escapes, and continuation ownership, use
[prose and examples](/reference/authoring/prose-and-examples).

## Inline comments

A plain `/* … */` comment on a member's rule describes that member — no `@modifier`/`@part`/`@pseudo`
line needed:

<<< ../../../../examples/documentation/reference-authoring-doc-comment-tags/inline-comments.css{css}

The comment attaches to whatever the next rule defines (a modifier, part, or pseudo-element); a comment
above the base rule or a non-member rule is ignored. When a member has **both** an inline comment and an
authored tag description, the `inlineComments` setting in `cssdoc.json` decides how they combine —
`append` (tag then comment, the default), `prepend`, `replace`, or `ignore`.

A `/* @todo … */` comment is captured as a to-do, not a description. For a doc-comment, use
`@remarks todo - …`. To-do remarks are private by default.

## Release stage and visibility

Use `@stage alpha`, `@stage beta`, `@stage experimental`, or `@stage stable` to describe release
maturity. [Config](/reference/project/config#stages) can add custom names or remove stages. Put
`{@private}` after the record name, as in `@component card {@private}`, for author-only records.
Lint reports misplaced metadata, but the parser still keeps the record private. Collection emitters
omit private records by default and accept `includeInternal: true` to include them. Unmarked records
are public.

## Annotations and refs

Use repeatable `@annotation` blocks to define named or numbered explanations. `@ref` cites one on
the record, and a prose-bearing `@ref` also defines it:

<<< ../../../../examples/documentation/reference-authoring-doc-comment-tags/annotations-and-refs.css{css}

A `/* @ref ID */` comment on a member rule cites the annotation at that location. An inline
reference can also define its explanation:

<<< ../../../../examples/documentation/reference-authoring-doc-comment-tags/annotations-and-refs-2.css{css}

Annotations and references are public unless marked `{@private}`. Public projection omits private
annotation text and private reference prose, but retains each reference's authored ID and attachment
site as an unlinked reference. A public reference to a private definition likewise keeps its ID
without revealing the definition. Emitters include public annotations by default; set
`includeAnnotations` to `false` to omit them from Markdown output.

## Object-model decorators

These flag tags constrain how downstream code can use or extend a record. They appear in the model's
`decorators` field and are used by documentation tooling, scaffolders, and code generators.

| Tag                  | Meaning                                                                            |
| -------------------- | ---------------------------------------------------------------------------------- |
| `@sealed`            | Protects declared properties from reset-like values such as `unset` and `initial`. |
| `@readonly`          | Treats a property set by the record as fixed.                                      |
| `@frozen`            | Combines the `@readonly` and `@sealed` checks.                                     |
| `@preventExtensions` | Signals that downstream tools should avoid adding new properties.                  |

<<< ../../../../examples/documentation/reference-authoring-doc-comment-tags/object-model-decorators.css{css}

The linter reports [`sealed-reset-value`](/reference/project/lint#sealed-reset-value) for a
disallowed reset keyword and [`readonly-redefinition`](/reference/project/lint#readonly-redefinition)
when a property has multiple values in a read-only record. A frozen record can trigger either
diagnostic. The browser continues to apply the CSS normally.

Public emitters omit decorators by default; opt in with `includeDecorators: true` on the emitter
options.

## Inline tags

Inside prose, use `{@link <reference>}` or `{@link <reference> | Label}`. Links can target records,
typed members, or a JSON-quoted external URL such as `{@link url("https://example.com") | Guide}`.
Use `@extends <reference>` for record-level prose inheritance.
Models record the outcome in `inheritance.status`; unresolved chains retain only their local
documentation. Parsing one stylesheet alone can't resolve source or provider scopes; project
loading resolves those scopes when their inputs are available.

Shared references can qualify a record by kind, source, or provider:
`component:button`, `source("src/button.css")::component:button`, and
`provider(ui, "src/button.css")::component:button`. Typed members append a selector, for example
`component:button#modifier(.button--quiet)`. Bare names must resolve uniquely; unavailable lookup
scope isn't treated as a confirmed missing target. A public link to a private target becomes its
authored label, or `reference` when it has no label.

See [CssReference](/reference/specification/grammar#production-cssreference) for the inline reference grammar.
