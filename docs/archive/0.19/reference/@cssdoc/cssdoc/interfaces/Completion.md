# Interface: Completion

Defined in: [packages/providers/src/types.ts:197](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/providers/src/types.ts#L197)

One completion item.

## Properties

### deprecated?

```ts
deprecated?: boolean;
```

Defined in: [packages/providers/src/types.ts:206](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/providers/src/types.ts#L206)

Whether the item is deprecated.

***

### detail?

```ts
detail?: string;
```

Defined in: [packages/providers/src/types.ts:202](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/providers/src/types.ts#L202)

A short type/hint shown beside the label.

***

### documentation?

```ts
documentation?: string;
```

Defined in: [packages/providers/src/types.ts:204](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/providers/src/types.ts#L204)

Markdown documentation.

***

### kind

```ts
kind: CompletionKind;
```

Defined in: [packages/providers/src/types.ts:200](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/providers/src/types.ts#L200)

***

### label

```ts
label: string;
```

Defined in: [packages/providers/src/types.ts:199](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/providers/src/types.ts#L199)

The text to insert (e.g. `-color-secondary`, `--value`).

***

### sortText?

```ts
sortText?: string;
```

Defined in: [packages/providers/src/types.ts:208](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/providers/src/types.ts#L208)

Editor sort hint, for grouping (e.g. direct modifiers before global ones).
