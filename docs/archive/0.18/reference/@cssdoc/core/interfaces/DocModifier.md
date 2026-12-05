# Interface: DocModifier

Defined in: [packages/core/src/grammar.ts:94](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/core/src/grammar.ts#L94)

The prose a `@modifier` tag contributes: a description and/or an inline deprecation replacement note.

## Properties

### affects?

```ts
affects?: object[];
```

Defined in: [packages/core/src/grammar.ts:115](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/core/src/grammar.ts#L115)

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

Defined in: [packages/core/src/grammar.ts:107](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/core/src/grammar.ts#L107)

Free-text alias guidance from an inline `@alias` tag on the modifier line.

***

### aliasCanonical?

```ts
aliasCanonical?: string;
```

Defined in: [packages/core/src/grammar.ts:109](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/core/src/grammar.ts#L109)

The canonical modifier this alias maps to, from `@alias {@link -canonical}` or `@alias -canonical`.

***

### deprecated?

```ts
deprecated?: string;
```

Defined in: [packages/core/src/grammar.ts:99](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/core/src/grammar.ts#L99)

Free-text replacement guidance from an inline `deprecated` tag on the modifier line.

***

### deprecatedCanonical?

```ts
deprecatedCanonical?: string;
```

Defined in: [packages/core/src/grammar.ts:105](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/core/src/grammar.ts#L105)

The canonical modifier this one deprecates, from a `{@link -canonical}` in the deprecation note
(e.g. `@deprecated {@link -color-danger}`). Stored without its leading dot, matching the AST-derived
`deprecated.canonical`, so an authored alias and a generated one resolve to the same reference.

***

### deprecatedFlag?

```ts
deprecatedFlag?: boolean;
```

Defined in: [packages/core/src/grammar.ts:97](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/core/src/grammar.ts#L97)

Set when the modifier carries a bare `@deprecated` (no note and no canonical link).

***

### description?

```ts
description?: string;
```

Defined in: [packages/core/src/grammar.ts:95](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/core/src/grammar.ts#L95)

***

### global?

```ts
global?: boolean;
```

Defined in: [packages/core/src/grammar.ts:113](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/core/src/grammar.ts#L113)

Set from an inline `@global` marker — this modifier applies to any record (not just its parent).

***

### interaction?

```ts
interaction?: boolean;
```

Defined in: [packages/core/src/grammar.ts:111](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/core/src/grammar.ts#L111)

Set from an inline `@interaction` marker — a JS-toggled class with no CSS of its own.
