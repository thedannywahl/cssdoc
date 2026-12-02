# Interface: ModifierHit

Defined in: [packages/core/src/modifier.ts:189](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/modifier.ts#L189)

One modifier found on a selector: its canonical name plus the derived `prop`/`value`.

## Properties

### name

```ts
name: string;
```

Defined in: [packages/core/src/modifier.ts:192](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/modifier.ts#L192)

The modifier as written, minus outer punctuation — `button--primary`, `-color-secondary`,
 `primary`, or `data-variant="ghost"`. Render it back with [ModifierMatcher.selectorFor](../classes/ModifierMatcher.md#selectorfor).

***

### pattern?

```ts
pattern?: boolean;
```

Defined in: [packages/core/src/modifier.ts:198](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/modifier.ts#L198)

Set when the name is a `*` family (e.g. `-icon-*`, derived from a `[class*="-icon-"]` selector).

***

### prop

```ts
prop: string;
```

Defined in: [packages/core/src/modifier.ts:194](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/modifier.ts#L194)

The property segment (a grouping key).

***

### value?

```ts
value?: string;
```

Defined in: [packages/core/src/modifier.ts:196](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/modifier.ts#L196)

The value segment; absent for boolean modifiers.
