# Interface: DocModifier

Defined in: [packages/core/src/grammar.ts:150](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/grammar.ts#L150)

The prose a `@modifier` tag contributes: a description and/or an inline deprecation replacement note.

## Properties

### affects?

```ts
affects?: object[];
```

Defined in: [packages/core/src/grammar.ts:172](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/grammar.ts#L172)

Set from an inline `@affects <component>.<target>` marker — a descendant record this modifier changes the rendering of.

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
alias?: string;
```

Defined in: [packages/core/src/grammar.ts:164](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/grammar.ts#L164)

Free-text alias guidance from an inline `@alias` tag on the modifier line.

***

### aliasCanonical?

```ts
aliasCanonical?: string;
```

Defined in: [packages/core/src/grammar.ts:166](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/grammar.ts#L166)

The canonical modifier this alias maps to, from `@alias {@link -canonical}` or `@alias -canonical`.

***

### deprecated?

```ts
deprecated?: string;
```

Defined in: [packages/core/src/grammar.ts:156](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/grammar.ts#L156)

Free-text replacement guidance from an inline `deprecated` tag on the modifier line.

***

### deprecatedCanonical?

```ts
deprecatedCanonical?: string;
```

Defined in: [packages/core/src/grammar.ts:162](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/grammar.ts#L162)

The canonical modifier this one deprecates, from a `{@link -canonical}` in the deprecation note
(e.g. `@deprecated {@link -color-danger}`). Stored without its leading dot, matching the AST-derived
`deprecated.canonical`, so an authored alias and a generated one resolve to the same reference.

***

### deprecatedFlag?

```ts
deprecatedFlag?: boolean;
```

Defined in: [packages/core/src/grammar.ts:154](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/grammar.ts#L154)

Set when the modifier carries a bare `@deprecated` (no note and no canonical link).

***

### description?

```ts
description?: string;
```

Defined in: [packages/core/src/grammar.ts:152](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/grammar.ts#L152)

Authored descriptive prose, when supplied.

***

### global?

```ts
global?: boolean;
```

Defined in: [packages/core/src/grammar.ts:170](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/grammar.ts#L170)

Set from an inline `@global` marker — this modifier applies to any record (not just its parent).

***

### interaction?

```ts
interaction?: boolean;
```

Defined in: [packages/core/src/grammar.ts:168](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/grammar.ts#L168)

Set from an inline `@interaction` marker — a JS-toggled class with no CSS of its own.
