# Interface: CssModifier

Defined in: [packages/core/src/model.ts:79](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L79)

A modifier variation on a component's base class. How modifiers are spelled is configurable (see
[ParseOptions.modifierConvention](CompileCustomMediaOptions.md#modifierconvention)); the default is BEM (`.button--primary`).

## Extends

- `CssDescribedSurface`

## Properties

### affects?

```ts
affects?: object[];
```

Defined in: [packages/core/src/model.ts:148](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L148)

Effects authored in repeatable `@affects` blocks.

#### description?

```ts
description?: string;
```

Optional authored explanation of the effect.

#### target

```ts
target: string;
```

Authored shared record or typed-member reference.

***

### alias?

```ts
alias?: object;
```

Defined in: [packages/core/src/model.ts:126](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L126)

Set when the modifier is an alias of another modifier. `canonical` names the canonical modifier;
`note` carries optional authored guidance.

#### canonical?

```ts
canonical?: string;
```

Modifier this alias maps to, when known.

#### canonicalSource?

```ts
canonicalSource?: "css" | "authored";
```

Origin of the canonical alias relationship.

#### note?

```ts
note?: string;
```

Authored alias guidance, when supplied.

#### target?

```ts
target?: string;
```

Original selector for the authored alias target.

***

### deprecated?

```ts
deprecated?: object;
```

Defined in: [packages/core/src/model.ts:108](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L108)

Set when the modifier is deprecated. `canonical` (from an AST alias marker) is the modifier class
to use instead; `note` is optional free-text replacement guidance.

#### authoredTarget?

```ts
authoredTarget?: string;
```

Original authored replacement selector when CSS supplies the effective target.

#### canonical?

```ts
canonical?: string;
```

Modifier to use instead, when known.

#### canonicalSource?

```ts
canonicalSource?: "css" | "authored";
```

Origin of the effective canonical target.

#### note?

```ts
note?: string;
```

Authored replacement guidance, when supplied.

#### target?

```ts
target?: string;
```

Original selector for the effective replacement target.

#### targetSpan?

```ts
targetSpan?: CssSourceSpan;
```

Source span of the CSS comment that supplied the effective target.

***

### description?

```ts
description?: string;
```

Defined in: [packages/core/src/model.ts:97](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L97)

Prose from a `@modifier` doc tag, when authored.

***

### global?

```ts
global?: boolean;
```

Defined in: [packages/core/src/model.ts:146](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L146)

Set via an authored `@modifier -x {@global} — …` marker: this modifier applies to any
any record (not just its parent). When set, the modifier is matched
globally during validation and consumption checks.

***

### inheritedDescription?

```ts
inheritedDescription?: CssInheritedDescription;
```

Defined in: [packages/core/src/model.ts:72](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L72)

Origin and visibility of inherited description text.

#### Inherited from

`CssDescribedSurface.inheritedDescription`

***

### interaction?

```ts
interaction?: boolean;
```

Defined in: [packages/core/src/model.ts:140](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L140)

Set via an authored `@modifier -x {@interaction} — …` marker: a class toggled by script (a
JS interaction hook, e.g. `-should-animate`). The modifier still requires a matching CSS selector.

***

### name

```ts
name: string;
```

Defined in: [packages/core/src/model.ts:85](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L85)

The modifier as written, minus its outer punctuation — its exact spelling depends on the
convention: `button--primary` (BEM, the default), `-color-secondary` (rscss), `primary`
(bare/OOCSS), or `data-variant="ghost"` (CUBE attribute).

***

### pattern?

```ts
pattern?: boolean;
```

Defined in: [packages/core/src/model.ts:95](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L95)

Set when this is a `*` family (e.g. `-icon-*`) rather than a single modifier — authored as
`@modifier -icon-*` and/or derived from a `[class*="-icon-"]` selector. Concrete usages
(`-icon-arrow`) are matched against it as instances.

***

### prop

```ts
prop: string;
```

Defined in: [packages/core/src/model.ts:87](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L87)

The property segment — a grouping key derived from the modifier (e.g. `color`, `variant`, `primary`).

***

### selector?

```ts
selector?: string;
```

Defined in: [packages/core/src/model.ts:103](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L103)

The original CSS selector when the modifier was authored with a non-class form (attribute, ID,
`:host`) or an alias — parallel to [CssPart.selector](CssPart.md#selector). Absent for class and bare-name
modifiers, which are the common AST-derived forms.

***

### value?

```ts
value?: string;
```

Defined in: [packages/core/src/model.ts:89](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L89)

The value segment, e.g. `secondary` or `ghost`; absent for boolean/flag modifiers.
