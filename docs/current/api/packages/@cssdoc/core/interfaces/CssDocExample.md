# Interface: CssDocExample

Defined in: [packages/core/src/model.ts:479](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L479)

An authored example and the metadata that travels with it during inheritance.

## Properties

### inheritedFrom?

```ts
inheritedFrom?: object;
```

Defined in: [packages/core/src/model.ts:487](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L487)

Original source record when this example was inherited.

#### file?

```ts
file?: string;
```

Optional source file of the source record.

#### name

```ts
name: string;
```

Canonical name of the source record.

#### providerId?

```ts
providerId?: string;
```

Provider containing the source record, when it isn't in the workspace.

***

### labels?

```ts
labels?: readonly string[];
```

Defined in: [packages/core/src/model.ts:483](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L483)

Labels used to select this example for an output.

***

### private?

```ts
private?: boolean;
```

Defined in: [packages/core/src/model.ts:485](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L485)

Whether the example is private authoring content.

***

### prose?

```ts
prose?: Omit<DocCommentProse, "exampleIndex">;
```

Defined in: [packages/core/src/model.ts:489](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L489)

Source-preserving prose and its original author.

***

### text

```ts
text: string;
```

Defined in: [packages/core/src/model.ts:481](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L481)

Verbatim example body.
