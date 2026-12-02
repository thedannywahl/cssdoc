# Interface: CssModifier

Defined in: [packages/core/src/model.ts:20](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/model.ts#L20)

A modifier variation on a component's base class. How modifiers are spelled is configurable (see
[ParseOptions.modifierConvention](CompileCustomMediaOptions.md#modifierconvention)); the default is BEM (`.button--primary`).

## Properties

### affects?

```ts
affects?: object[];
```

Defined in: [packages/core/src/model.ts:86](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/model.ts#L86)

Set via an authored inline `@modifier -x — @affects <component>.<target> …` marker: this modifier
changes how a *descendant record* (typically a sub-component reached via `@structure`/`@memberOf`)
renders — e.g. `.table.-layout-stacked .table-cell::before {…}`. `target` is a part, pseudo-element,
or state name on `component`; the CSS rule causing the effect lives in that other record's own
stylesheet, not this one, so there'd otherwise be nothing on this modifier pointing a reader there.

#### component

```ts
component: string;
```

Name of the affected record.

#### description?

```ts
description?: string;
```

Optional authored explanation of the effect.

#### target

```ts
target: string;
```

Name of the affected part, pseudo-element, or state.

***

### alias?

```ts
alias?: object;
```

Defined in: [packages/core/src/model.ts:60](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/model.ts#L60)

Set when the modifier is an alias of another modifier. `canonical` names the canonical modifier;
`note` carries optional authored guidance from an inline `@alias` tag.

#### canonical?

```ts
canonical?: string;
```

Modifier this alias maps to, when known.

#### note?

```ts
note?: string;
```

Authored alias guidance, when supplied.

***

### deprecated?

```ts
deprecated?: object;
```

Defined in: [packages/core/src/model.ts:50](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/model.ts#L50)

Set when the modifier is deprecated. `canonical` (from an AST alias marker) is the modifier class
to use instead; `note` (from an authored inline deprecation tag on the `@modifier` line) is
free-text replacement guidance for cases where the replacement isn't itself a modifier.

#### canonical?

```ts
canonical?: string;
```

Modifier to use instead, when known.

#### note?

```ts
note?: string;
```

Authored replacement guidance, when supplied.

***

### description?

```ts
description?: string;
```

Defined in: [packages/core/src/model.ts:38](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/model.ts#L38)

Prose from a `@modifier` doc tag, when authored.

***

### global?

```ts
global?: boolean;
```

Defined in: [packages/core/src/model.ts:78](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/model.ts#L78)

Set via an authored inline `@modifier -x — @global …` marker: this modifier applies to any
any record (not just its parent). When set, the modifier is matched
globally during validation and consumption checks.

***

### interaction?

```ts
interaction?: boolean;
```

Defined in: [packages/core/src/model.ts:72](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/model.ts#L72)

Set via an authored inline `@modifier -x — @interaction …` marker: a class toggled by script (a
JS interaction hook, e.g. `-should-animate`) that carries no CSS declarations of its own. Exempts
the modifier from the "documented modifier isn't defined by any selector" check, since it's
expected to have no CSS backing.

***

### name

```ts
name: string;
```

Defined in: [packages/core/src/model.ts:26](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/model.ts#L26)

The modifier as written, minus its outer punctuation — its exact spelling depends on the
convention: `button--primary` (BEM, the default), `-color-secondary` (rscss), `primary`
(bare/OOCSS), or `data-variant="ghost"` (CUBE attribute).

***

### pattern?

```ts
pattern?: boolean;
```

Defined in: [packages/core/src/model.ts:36](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/model.ts#L36)

Set when this is a `*` family (e.g. `-icon-*`) rather than a single modifier — authored as
`@modifier -icon-*` and/or derived from a `[class*="-icon-"]` selector. Concrete usages
(`-icon-arrow`) are matched against it as instances.

***

### prop

```ts
prop: string;
```

Defined in: [packages/core/src/model.ts:28](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/model.ts#L28)

The property segment — a grouping key derived from the modifier (e.g. `color`, `variant`, `primary`).

***

### selector?

```ts
selector?: string;
```

Defined in: [packages/core/src/model.ts:44](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/model.ts#L44)

The original CSS selector when the modifier was authored with a non-class form (attribute, ID,
`:host`) or an alias — parallel to [CssPart.selector](CssPart.md#selector). Absent for class and bare-name
modifiers, which are the common AST-derived forms.

***

### value?

```ts
value?: string;
```

Defined in: [packages/core/src/model.ts:30](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/model.ts#L30)

The value segment, e.g. `secondary` or `ghost`; absent for boolean/flag modifiers.
