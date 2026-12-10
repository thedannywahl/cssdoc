# Interface: ModifierHit

Defined in: [packages/core/src/modifier.ts:251](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/modifier.ts#L251)

One modifier found on a selector: its canonical name plus the derived `prop`/`value`.

## Properties

### name

```ts
name: string;
```

Defined in: [packages/core/src/modifier.ts:254](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/modifier.ts#L254)

The modifier as written, minus outer punctuation — `button--primary`, `-color-secondary`,
 `primary`, or `data-variant="ghost"`. Render it back with [ModifierMatcher.selectorFor](../classes/ModifierMatcher.md#selectorfor).

***

### pattern?

```ts
pattern?: boolean;
```

Defined in: [packages/core/src/modifier.ts:260](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/modifier.ts#L260)

Set when the name is a `*` family (e.g. `-icon-*`, derived from a `[class*="-icon-"]` selector).

***

### prop

```ts
prop: string;
```

Defined in: [packages/core/src/modifier.ts:256](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/modifier.ts#L256)

The property segment (a grouping key).

***

### value?

```ts
value?: string;
```

Defined in: [packages/core/src/modifier.ts:258](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/modifier.ts#L258)

The value segment; absent for boolean modifiers.
