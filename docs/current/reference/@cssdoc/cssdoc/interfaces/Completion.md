# Interface: Completion

Defined in: [packages/providers/src/types.ts:209](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/providers/src/types.ts#L209)

One completion item.

## Properties

### deprecated?

```ts
deprecated?: boolean;
```

Defined in: [packages/providers/src/types.ts:219](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/providers/src/types.ts#L219)

Whether the item is deprecated.

***

### detail?

```ts
detail?: string;
```

Defined in: [packages/providers/src/types.ts:215](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/providers/src/types.ts#L215)

A short type/hint shown beside the label.

***

### documentation?

```ts
documentation?: string;
```

Defined in: [packages/providers/src/types.ts:217](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/providers/src/types.ts#L217)

Markdown documentation.

***

### kind

```ts
kind: CompletionKind;
```

Defined in: [packages/providers/src/types.ts:213](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/providers/src/types.ts#L213)

Category of the suggested item.

***

### label

```ts
label: string;
```

Defined in: [packages/providers/src/types.ts:211](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/providers/src/types.ts#L211)

The text to insert (e.g. `-color-secondary`, `--value`).

***

### sortText?

```ts
sortText?: string;
```

Defined in: [packages/providers/src/types.ts:221](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/providers/src/types.ts#L221)

Editor sort hint, for grouping (e.g. direct modifiers before global ones).
