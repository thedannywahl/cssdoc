# Interface: ModifierConvention

Defined in: [packages/core/src/modifier.ts:52](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/modifier.ts#L52)

How a modifier attaches to a component's base class.

- `chained` — a separate class on the base element: `.base.primary` (bare/OOCSS), `.base.-mod`
  (rscss), `.base.is-open` (state). `separator` is the required class prefix (`""` = any chained
  class, `-`, `is-`).
- `suffix` — appended into the base class name itself: `.button--primary` (BEM/SUIT). `separator` is
  the delimiter between the base and the modifier body (`--`).
- `attribute` — an attribute selector on the base element: `.card[data-variant="ghost"]` (CUBE).
  `separator` is the required attribute-name prefix (`data-`; `""` = any attribute).

## Properties

### elementSeparator?

```ts
elementSeparator?: string | string[];
```

Defined in: [packages/core/src/modifier.ts:66](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/modifier.ts#L66)

The delimiter that marks a **BEM-style element** inside the base class name (e.g. `"__"` in
`.block__element`). When set (`suffix` structure only), a matching class is recorded as a
[part](https://cssdoc.dev) rather than a modifier. Its own modifiers
(`.block__element--mod`) are captured as part of the element name for now.

***

### propValue?

```ts
propValue?: boolean;
```

Defined in: [packages/core/src/modifier.ts:90](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/modifier.ts#L90)

Split the modifier body into `prop`/`value` on [ModifierConvention.propValueSeparator](#propvalueseparator)?
Defaults to `false`. Ignored for `attribute` (which always derives `prop` from the attribute name
and `value` from the attribute value).

***

### propValueSeparator?

```ts
propValueSeparator?: string;
```

Defined in: [packages/core/src/modifier.ts:92](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/modifier.ts#L92)

The separator for the `prop`/`value` split. Defaults to `-`.

***

### pseudoElements?

```ts
pseudoElements?: string[];
```

Defined in: [packages/core/src/modifier.ts:84](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/modifier.ts#L84)

Native pseudo-elements (without the `::`) to document when they appear on a component's selectors,
e.g. `["before", "after"]`. Defaults to [DEFAULT\_PSEUDO\_ELEMENTS](../variables/DEFAULT_PSEUDO_ELEMENTS.md) — a curated set of standard
pseudo-elements, excluding vendor/experimental ones. Shadow `::part()` is handled separately.

***

### separator

```ts
separator: string | string[];
```

Defined in: [packages/core/src/modifier.ts:59](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/modifier.ts#L59)

The prefix/delimiter, interpreted per [ModifierConvention.structure](#structure). May be a single
string or several — any one of which marks a modifier. Separators are matched literally.

***

### statePrefixes?

```ts
statePrefixes?: string[];
```

Defined in: [packages/core/src/modifier.ts:72](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/modifier.ts#L72)

Class prefixes that mark a **state** rather than a modifier (e.g. `["is-", "has-"]`). A class
chained to the base whose name starts with one of these is recorded as a state, and is never
treated as a modifier. Opt-in; no preset sets it by default.

***

### statePseudoClasses?

```ts
statePseudoClasses?: string[];
```

Defined in: [packages/core/src/modifier.ts:78](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/modifier.ts#L78)

Native pseudo-classes (without the `:`) to recognize as states when they appear on the base,
e.g. `["disabled", "checked"]`. Defaults to [DEFAULT\_STATE\_PSEUDO\_CLASSES](../variables/DEFAULT_STATE_PSEUDO_CLASSES.md) — a curated set
of form/UI states, deliberately excluding ubiquitous interaction pseudos (`:hover`, `:focus`).

***

### structure

```ts
structure: "chained" | "suffix" | "attribute";
```

Defined in: [packages/core/src/modifier.ts:54](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/modifier.ts#L54)

The structural form. An open union — further forms may be added without a breaking change.
