# Interface: Completion

Defined in: [packages/providers/src/types.ts:252](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/providers/src/types.ts#L252)

One completion item.

## Properties

### deprecated?

```ts
deprecated?: boolean;
```

Defined in: [packages/providers/src/types.ts:262](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/providers/src/types.ts#L262)

Whether the item is deprecated.

***

### detail?

```ts
detail?: string;
```

Defined in: [packages/providers/src/types.ts:258](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/providers/src/types.ts#L258)

A short type/hint shown beside the label.

***

### documentation?

```ts
documentation?: string;
```

Defined in: [packages/providers/src/types.ts:260](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/providers/src/types.ts#L260)

Markdown documentation.

***

### kind

```ts
kind: CompletionKind;
```

Defined in: [packages/providers/src/types.ts:256](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/providers/src/types.ts#L256)

Category of the suggested item.

***

### label

```ts
label: string;
```

Defined in: [packages/providers/src/types.ts:254](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/providers/src/types.ts#L254)

The text to insert (e.g. `-color-secondary`, `--value`).

***

### sortText?

```ts
sortText?: string;
```

Defined in: [packages/providers/src/types.ts:264](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/providers/src/types.ts#L264)

Editor sort hint, for grouping (e.g. direct modifiers before global ones).
