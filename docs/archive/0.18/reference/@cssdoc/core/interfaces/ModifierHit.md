# Interface: ModifierHit

Defined in: [packages/core/src/modifier.ts:151](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/core/src/modifier.ts#L151)

One modifier found on a selector: its canonical name plus the derived `prop`/`value`.

## Properties

### name

```ts
name: string;
```

Defined in: [packages/core/src/modifier.ts:154](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/core/src/modifier.ts#L154)

The modifier as written, minus outer punctuation — `button--primary`, `-color-secondary`,
 `primary`, or `data-variant="ghost"`. Render it back with [ModifierMatcher.selectorFor](../classes/ModifierMatcher.md#selectorfor).

***

### pattern?

```ts
pattern?: boolean;
```

Defined in: [packages/core/src/modifier.ts:160](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/core/src/modifier.ts#L160)

Set when the name is a `*` family (e.g. `-icon-*`, derived from a `[class*="-icon-"]` selector).

***

### prop

```ts
prop: string;
```

Defined in: [packages/core/src/modifier.ts:156](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/core/src/modifier.ts#L156)

The property segment (a grouping key).

***

### value?

```ts
value?: string;
```

Defined in: [packages/core/src/modifier.ts:158](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/core/src/modifier.ts#L158)

The value segment; absent for boolean modifiers.
