# Interface: ExampleFilter

Defined in: [packages/core/src/examples.ts:4](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/examples.ts#L4)

Label selection for examples, including whether to keep unlabeled examples.

## Properties

### includeUnlabeled?

```ts
includeUnlabeled?: boolean;
```

Defined in: [packages/core/src/examples.ts:8](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/examples.ts#L8)

Keep examples without labels. Defaults to true.

***

### labels

```ts
labels: readonly string[];
```

Defined in: [packages/core/src/examples.ts:6](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/examples.ts#L6)

An example matches if it has any of these labels.
