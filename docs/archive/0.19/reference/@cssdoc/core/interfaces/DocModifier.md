# Interface: DocModifier

Defined in: [packages/core/src/grammar.ts:142](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/grammar.ts#L142)

The prose a `@modifier` tag contributes: a description and/or an inline deprecation replacement note.

## Properties

### affects?

```ts
affects?: object[];
```

Defined in: [packages/core/src/grammar.ts:163](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/grammar.ts#L163)

Set from an inline `@affects <component>.<target>` marker — a descendant record this modifier changes the rendering of.

#### component

```ts
component: string;
```

#### description?

```ts
description?: string;
```

#### target

```ts
target: string;
```

***

### alias?

```ts
alias?: string;
```

Defined in: [packages/core/src/grammar.ts:155](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/grammar.ts#L155)

Free-text alias guidance from an inline `@alias` tag on the modifier line.

***

### aliasCanonical?

```ts
aliasCanonical?: string;
```

Defined in: [packages/core/src/grammar.ts:157](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/grammar.ts#L157)

The canonical modifier this alias maps to, from `@alias {@link -canonical}` or `@alias -canonical`.

***

### deprecated?

```ts
deprecated?: string;
```

Defined in: [packages/core/src/grammar.ts:147](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/grammar.ts#L147)

Free-text replacement guidance from an inline `deprecated` tag on the modifier line.

***

### deprecatedCanonical?

```ts
deprecatedCanonical?: string;
```

Defined in: [packages/core/src/grammar.ts:153](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/grammar.ts#L153)

The canonical modifier this one deprecates, from a `{@link -canonical}` in the deprecation note
(e.g. `@deprecated {@link -color-danger}`). Stored without its leading dot, matching the AST-derived
`deprecated.canonical`, so an authored alias and a generated one resolve to the same reference.

***

### deprecatedFlag?

```ts
deprecatedFlag?: boolean;
```

Defined in: [packages/core/src/grammar.ts:145](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/grammar.ts#L145)

Set when the modifier carries a bare `@deprecated` (no note and no canonical link).

***

### description?

```ts
description?: string;
```

Defined in: [packages/core/src/grammar.ts:143](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/grammar.ts#L143)

***

### global?

```ts
global?: boolean;
```

Defined in: [packages/core/src/grammar.ts:161](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/grammar.ts#L161)

Set from an inline `@global` marker — this modifier applies to any record (not just its parent).

***

### interaction?

```ts
interaction?: boolean;
```

Defined in: [packages/core/src/grammar.ts:159](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/grammar.ts#L159)

Set from an inline `@interaction` marker — a JS-toggled class with no CSS of its own.
