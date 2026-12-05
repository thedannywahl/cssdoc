# Interface: Completion

Defined in: [packages/providers/src/types.ts:196](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/providers/src/types.ts#L196)

One completion item.

## Properties

### deprecated?

```ts
deprecated?: boolean;
```

Defined in: [packages/providers/src/types.ts:205](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/providers/src/types.ts#L205)

Whether the item is deprecated.

***

### detail?

```ts
detail?: string;
```

Defined in: [packages/providers/src/types.ts:201](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/providers/src/types.ts#L201)

A short type/hint shown beside the label.

***

### documentation?

```ts
documentation?: string;
```

Defined in: [packages/providers/src/types.ts:203](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/providers/src/types.ts#L203)

Markdown documentation.

***

### kind

```ts
kind: CompletionKind;
```

Defined in: [packages/providers/src/types.ts:199](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/providers/src/types.ts#L199)

***

### label

```ts
label: string;
```

Defined in: [packages/providers/src/types.ts:198](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/providers/src/types.ts#L198)

The text to insert (e.g. `-color-secondary`, `--value`).

***

### sortText?

```ts
sortText?: string;
```

Defined in: [packages/providers/src/types.ts:207](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/providers/src/types.ts#L207)

Editor sort hint, for grouping (e.g. direct modifiers before global ones).
