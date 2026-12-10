# Selectors and structure

cssdoc reads selectors to identify a record's base and CSS members. Use the examples here to
handle explicit selectors, relate records, and describe layouts with more than one valid shape.
See [Doc-comment tags](/reference/authoring/doc-comment-tags) for the tag vocabulary and description syntax.

## Non-class base selectors (`@selector`)

When a component's base isn't a plain class — it's an attribute selector, an ID, a compound selector,
or a shadow-DOM host — use `@selector` to tell cssdoc what the root element looks like:

```css [non-class-base-selectors-selector.css]
/**
 * @component x-banner - A dismissible announcement banner (shadow DOM web component).
 * @selector :host
 */
:host {
  display: block;
}
```

Without `@selector`, cssdoc looks for a bare single-class rule that matches the record name or ends
with it. For `@component button`, `.app-button` takes precedence over an earlier `.helper` rule.
If no class matches the name, cssdoc uses the first bare class. With no bare class it falls back to
the record name with a leading dot. An explicit `@selector` skips inference.
The tag takes one CSS selector and doesn't accept prose. Functional selectors and quoted attribute
values can contain whitespace; for a selector with combinators, the first compound supplies the base.

| Form                     | Example                                           |
| ------------------------ | ------------------------------------------------- |
| Class (inferred anyway)  | `@selector .my-button`                            |
| Attribute                | `@selector [data-slot="action"]`                  |
| Compound attribute       | `@selector [data-slot="action"][aria-hidden="x"]` |
| ID                       | `@selector #dismiss`                              |
| Shadow host              | `@selector :host`                                 |
| Shadow host with context | `@selector :host-context(.dark-theme)`            |

## Non-class `@part` selectors

Parts can reference any CSS selector, not only `.class` names. The derived name (used as the part's
key in the model) follows these rules:

| Authored tag                                       | Stored name | Stored selector                |
| -------------------------------------------------- | ----------- | ------------------------------ |
| `@part .item — <desc>`                             | `item`      | _(class; selector is `.item`)_ |
| `@part .item:hover — <desc>`                       | `item`      | `.item:hover`                  |
| `@part .item.is-active — <desc>`                   | `item`      | `.item.is-active`              |
| `@part [data-slot="action"] — <desc>`              | `data-slot` | `[data-slot="action"]`         |
| `@part #dismiss — <desc>`                          | `dismiss`   | `#dismiss`                     |
| `@part :host — <desc>`                             | `host`      | `:host`                        |
| `@part [data-slot="action"] {@as action} — <desc>` | `action`    | `[data-slot="action"]`         |

The last form uses `{@as action}` to override the documentation name without changing the selector.
For a selector whose final compound contains a single CSS-derived part class, that class supplies the
part name regardless of class order. If the compound matches multiple derived parts, cssdoc reports
`ambiguous-surface` and doesn't attach the prose to either part. Use a selector that identifies one
part. When no derived part matches, the first class supplies the name.

The `surface-not-found` lint rule checks the stored selector (not the derived name) against the
stylesheet, so `@part [data-slot="action"]` needs a matching selector in the record's CSS.
Matching uses CSS syntax rather than raw string equality.

To document a CSS-derived **family** of modifiers, use a `*` wildcard in the name —
`@modifier -icon-* — <desc>` (`*` matches any run of `[\w-]`). A family appears in the model and
hover, and a concrete usage such as `-icon-arrow` can resolve to it. cssdoc derives a family from a
`class` attribute selector on the base: `.base[class*="-icon-"]` yields the `-icon-*` family,
using the
operator's real semantics: `[class*="…"]` (contains) and `[class~="…"]`/`[class$="…"]` (exact word /
suffix) count, while `[class^="…"]` does not (it anchors to the base class, not a chained modifier).

cssdoc documents a **native pseudo-element** (`::before`, `::after`, `::marker`, `::selection`, and the
other standard ones) as soon as a selector styles it — `@pseudo ::before — <desc>` only adds prose.
The documented pseudo-element must match a CSS selector or `surface-not-found` is reported.
Recognition is a curated allow-list, so vendor/experimental pseudo-elements (`::-webkit-*`) don't
become API; extend it with `pseudoElements` in the modifier convention. Shadow `::part()` stays its own
thing (`@csspart`).

## Deprecating a modifier

Mark a modifier deprecated in its header and point at its replacement with `{@replacement ...}`:

```css [deprecating-a-modifier.css]
/**
 * @component alert
 * @modifier .alert--error {@deprecated} {@replacement .alert--danger} - Use the new variant.
 * @modifier alert--danger — Destructive or irreversible actions.
 */
.alert {
  padding: 1rem;
}
.alert--danger {
  color: red;
}
.alert--error {
  color: red;
}
```

The deprecation and its canonical replacement flow into the model — and into the lint rules and the
editor's replace-with-canonical quick-fix.

## Documenting a JS-interaction hook

Some classes are toggled by script, such as an animation trigger or loading flag. Mark a CSS-backed
modifier with `{@interaction}` in its header:

```css [documenting-a-js-interaction-hook.css]
/**
 * @component progress-circle
 * @modifier .progress-circle--animate {@interaction} - Toggled by JS while the ring's
 *   growth animation runs.
 */
.progress-circle {
  display: inline-block;
}
.progress-circle--animate {
  animation: grow 1s;
}
```

The marker doesn't create a modifier or exempt it from CSS backing. An unmatched annotation stays
available for diagnostics and migration but isn't added to the resolved CSS surface.

## Documenting a modifier's effect on a descendant record

A modifier sometimes changes how a _different, already-documented_ record renders — a `table`'s
`table--stacked` modifier can change how `table-cell` renders (adding a generated label via
`::before`), through a rule that lives in `table-cell`'s own stylesheet
(`.table--stacked .table-cell::before {…}`). Nothing on `table`'s side would otherwise point a
reader at that effect. Use a separate `@affects` block with a source modifier and typed target:

```css [table.css]
/**
 * @component table
 * @modifier .table--stacked - Stacks the table.
 * @affects modifier(.table--stacked) -> component:table-cell#pseudo-element(::before) - Adds a generated label.
 */
.table {
  display: grid;
}

/* Stack the table's cells vertically. */
.table--stacked {
  grid-template-columns: 1fr;
}

/** @component table-cell */
.table-cell {
  padding: 0.5rem;
}

.table--stacked .table-cell::before {
  content: attr(data-label);
}
```

The source modifier must resolve in the current record. The target record and typed surface are
checked when their source evidence is available. You can list targets separated by top-level commas;
they share the description. Repeat the block for different descriptions. An effect is authored
documentation and doesn't require a CSS selector connecting its endpoints.

## Declaring family membership with `@memberOf`

`@structure` documents _containment_ — a fixed position inside one parent's own tree, discovered by
nesting a rule inside another record's `@structure` body. `@related` is a loose, undirected "see also"
cross-reference, and doesn't feed the Subcomponents section at all. `@memberOf` sits between the two: it
declares a record is part of another record's family — cross-linking into that parent's Subcomponents
section — without requiring the member to be nested in the parent's own `@structure` at all. Use it when
a sub-component doesn't have one fixed position (a table's row/cell classes can plausibly be reused
outside a table), or when it lives in a different file/sheet than its parent.

Markdown builds resolve related links in the relationship's source scope and use the configured
destination and base URL. Missing or ambiguous destinations render as plain names.

```css [declaring-family-membership-with-memberof.css]
/** @component table */
.table {
  width: 100%;
}

/**
 * @component table-cell - A table data cell.
 * @memberOf table
 */
.table-cell {
}
```

The `{@restricted}` marker marks the member as **never valid standalone or under a different parent**:

```css [declaring-family-membership-with-memberof-2.css]
/**
 * @component side-nav-bar
 * @structure
 * .side-nav-bar {
 *   .side-nav-bar-item {}
 * }
 */
.side-nav-bar {
  display: grid;
}

/**
 * @component side-nav-bar-item - One navigation entry in a side nav rail.
 * @memberOf side-nav-bar {@restricted}
 */
.side-nav-bar-item {
}
```

`{@restricted}` is independent of `@sealed`/`@preventExtensions` — those constrain whether a record's _own_
API surface can be extended; `{@restricted}` constrains _where the record may appear at all_. It
doesn't make the record private in rendered output.

A dotted name (`menu.item`) can imply its immediate parent only during resolution, with complete
scope and no explicit child or parent-side claim. It isn't an authored memberOf declaration.
See [membership policies](/reference/authoring/relationships#resolution-policies) for conflicts,
reciprocity, restrictions, and unresolved outcomes.

### Declaring members from the parent's side with `@member`

`@memberOf` is authored on the child. When a set of members doesn't share a dotted name with their
parent (so there's nothing to infer from), the parent can declare them directly instead:

```css [declaring-members-from-the-parent-s-side-with-member.css]
/**
 * @component tabs - A tabbed panel.
 * @member tab, panel
 */
.tabs {
  display: grid;
}

/** @component tab */
.tab {
  cursor: pointer;
}

/** @component panel */
.panel {
  padding: 1rem;
}
```

Each name is validated the same way `@memberOf`'s parent reference is — it must be a documented
record, or linting flags it. `@member` and `@memberOf` both feed the same Subcomponents section; a
member doesn't need to declare `@memberOf` back. A comma-separated `@member` list shares its
restriction marker. The source migrator converts valid legacy `@members` lists to `@member` lists.

Use `{@restricted}` when the relationship is only valid inside the parent. This affects usage
validation, not output visibility. Public output omits `@member`, `@memberOf`, and `@related`
relationships to internal records. It also omits relationships when an incomplete lookup cannot
establish target visibility.

## Structure trees

Inside `@structure`, mark a nested `@member` reference with the trailing keyword `restricted` when
that member is only valid under the declared parent (for example, `@member tab restricted {}`). This
uses the same restriction vocabulary as `@member` and `@memberOf` metadata. The source migrator
rewrites the legacy trailing `private` keyword to `restricted`.

```css [tabs.css]
/**
 * @component tabs - A tabbed panel.
 * @remarks - Roving-tabindex keyboard nav; one panel visible at a time.
 * @modifier tabs--quiet — Lower-emphasis controls.
 * @part .list — Holds the tab buttons.
 * @part .tab — A single tab. `[data-state="selected"]` marks the active tab.
 * @part .panel — Displays the active tab's content.
 * @structure
 * .tabs {
 *   .list {
 *     .tab {}
 *   }
 *   .panel {}
 * }
 * @remarks a11y - Tabs use roving tabindex; panels are labelled by their tab.
 * @stage beta
 */
.tabs {
  display: grid;
}
.tabs--quiet {
  gap: 0.25rem;
}
.tabs .list {
  display: flex;
}
.tabs .tab {
  padding: 0.5rem;
}
.tabs .tab[data-state="selected"] {
  font-weight: bold;
}
.tabs .panel {
  padding: 1rem;
}
```

With [`render.structureView`](/reference/project/config#sections-and-structure-views) set to `"text"`,
the generated Structure section shows this tree:

```text
.tabs
  .list
    .tab
  .panel
```

[`@structure`](/reference/specification/grammar#production-structuretag) uses nested CSS. Each rule's selector
is an element, and the rules nested inside it are its children. Keep selectors focused on shape:
document modifiers, states, icons, and utilities in their respective surfaces instead.
For example, the following tree requires a tab in the list:

```css [structure-trees.css]
/**
 * @structure
 * .tabs {
 *   .list { .tab {} }
 *   .panel {}
 * }
 */
```

You can caption the tree with a leading one-line description before the CSS begins — the prose up to
the first rule is the description, and everything from the first selector on is the tree:

```css [structure-trees-2.css]
/**
 * @structure - How the parts nest in the DOM.
 * .tabs {
 *   .list { .tab {} }
 * }
 */
```

Three more things a node can express:

- **Cardinality** — a trailing pseudo on the selector: `:optional` (0..1), `:many` (0..n), or
  `:one-or-more` (1..n), with `:opt` and `:more` as shorthands. A bare `:max-<n>` bounds `:many` to 0..N
  (e.g. `:max-2`), and a chained `:one-or-more:max-<n>` (or `:more:max-<n>`) bounds `:one-or-more` to
  1..N. No marker means the child is **required** (present when the component is used). It's a pseudo
  (not a `/* … */` comment) because `@structure`
  lives inside a doc comment where CSS comments can't nest.
- **Content** — a `slot` node (or `slot[name="x"]`) marks where light-DOM content goes; it resolves to
  the component's default (or named) `@slot` and renders as ‹content› rather than a literal element.
- **Subcomponents** — reference another documented component with a typed reference such as
  `@component close-button {}`. Its own modifiers and parts live in its own docs.
- **Scope boundary** — a `@scope (…) { … }` at-rule wraps its children in a named scope group. The
  scope prelude is used as a label in both the Mermaid diagram (a subgraph) and the text tree.

```css [structure-trees-3.css]
/**
 * @slot — The alert message.
 * @structure
 * .alert {
 *   slot {}
 *   @component close-button:optional {}
 * }
 */
```

Using `@scope` inside `@structure`:

```css [structure-trees-4.css]
/**
 * @structure
 * @scope (.menu) {
 *   :scope > .item {}
 *   :scope > .separator:optional {}
 * }
 */
```

CSS at-rules whose names are not cssdoc tags (`@scope`, `@media`, `@layer`, etc.) are treated as CSS
content within `@structure` and are never mis-read as new doc-comment tag blocks.

CSS `@scope` blocks enclosing a record's rules are also exposed separately from `@structure` in the
record's `scopes` model field and rendered under **CSS scopes**. Nested scope occurrences remain
separate; source spans are available through the semantic index.

### Alternative structures (`@variant`)

Some elements have more than one valid DOM shape, and only one applies at a time — e.g. a `<progress>`
wrapped inside its `<label>`, or a `<label for>` pointing at a sibling `<progress id>`. `@structure`'s
tree has a single root, so express "pick one of these" with a top-level `@variant <name>? { … }` block
per alternative — the name is optional (an unlabeled `@variant` renders as "Variant N"):

```css [alternative-structures-variant.css]
/**
 * @component progress-display
 * @selector progress
 * @structure
 * @variant wrapped {
 *   label { progress {} }
 * }
 * @variant labelled {
 *   label {}
 *   progress {}
 * }
 */
progress {
  width: 100%;
}
```

Each variant is validated independently against the record's base class and documented members.
The lint rule doesn't resolve sibling records by bare class, so use typed record references where
appropriate.
By default the rendered Structure section shows one combined diagram with a labelled subgraph per
variant; set `render.structureVariantView: "sections"` in `cssdoc.json` for separate `### Variant: <name>`
subsections instead.

A `@variant` block can also nest inside a parent node's body, one level below the top — that's a local
choice at _one child position_, not a whole-tree alternation: the rest of the tree stays fixed, and only
that position is filled by exactly one of the alternatives. Useful when one slot holds either a single
element or a wrapper around several:

```css [action-row.css]
/** @component button */
.button {
  padding: 0.5rem;
}

/**
 * @component action-row
 * @slot — The row's content.
 * @part .button-group — Groups related actions.
 * @structure
 * .action-row {
 *   slot {}
 *   @variant single {
 *     @component button:optional {}
 *   }
 *   @variant group {
 *     .button-group:optional {
 *       @component button:one-or-more:max-2 {}
 *     }
 *   }
 * }
 */
.action-row {
  display: flex;
}
.action-row .button-group {
  display: flex;
  gap: 0.25rem;
}
```

Here `.action-row` always has its content slot, then either a single optional button or an optional
`.button-group` wrapper holding one to two buttons — never both, and never a button-group with more than
two. Nested `@variant` renders the same way top-level `@variant` does — a labelled subgraph per
alternative in the diagram, a grouped sub-list in the text tree — just local to that position instead of
wrapping the whole diagram.

Every bare class named in an `@structure` selector should be the component's base class or a
documented member; otherwise `structure-unknown-selector` warns. This rule doesn't resolve siblings.
Exempt other externals (utilities) with `ruleOptions.structureIgnore` in `cssdoc.json`.

### Optional-ancestor wrappers

Sometimes the notable structure is an _optional ancestor_ — a wrapper the component sits inside. Root
the tree at the wrapper and mark it `:opt`; because the component's own class appears beneath it, cssdoc
recognizes the wrapper as a valid ancestor (no `structureIgnore`), and the diagram carries the `0..1` on
the root. `@wrapper` adds prose to a wrapper node the same way `@modifier` annotates a modifier.

`@wrapper` accepts the same selector forms as `@part` and `@modifier` — class, attribute, ID, and
`:host` — with an optional `{@as name}` documentation-name override:

```css [optional-ancestor-wrappers.css]
/**
 * @slot — The target being badged.
 * @wrapper .badge-wrapper — Optional; anchors the badge over a target.
 * @structure
 * .badge-wrapper:opt {
 *   slot {}
 *   .badge {}
 * }
 */
```

When the wrapper node isn't a plain class, use the appropriate selector form:

```css [optional-ancestor-wrappers-2.css]
/**
 * @wrapper #dismiss — Dismiss trigger; present when the banner is dismissible.
 * @wrapper [data-slot="action"] — Optional call-to-action area.
 * @structure
 * :host {
 *   #dismiss:optional {}
 *   [data-slot="action"]:optional {}
 * }
 */
```

An override (`@wrapper <sel> {@as name} — <desc>`) changes the derived name while the original selector
is used for matching against the structure node.

## Composition

Use `@component` and `@structure` for a page shell or other composition. See
[Document composition](/guide/write/layouts) for a complete example. Use a typed reference such as
`@component site-header {}` to select another record by kind and ID. Keep node selectors focused on the elements and components in the
layout. Document their variants and states in the corresponding records.

Use a single-selector `:is()` to show that the same element carries two classes. For example,
`.toolbar:is(.site-header)` describes a toolbar that also carries the site header class. To show
alternative component types at one position, use a selector list. A cardinality marker at the end
of a list applies to the whole position, as in `.table-cell, .table-row-header:one-or-more`.

Attach a profile name to a typed reference, for example
`@component site-header (--desktop-header) {}`, to identify a breakpoint-specific composition.
Declare the profile with `@custom-media` or use
[`compileCustomMediaDeclarations`](/api/packages/@cssdoc/core/functions/compileCustomMediaDeclarations)
in your build.
