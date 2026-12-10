# Interface: CssDocText

Defined in: [packages/core/src/model.ts:493](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L493)

A repeatable prose item with privacy and original-source metadata.

## Properties

### inheritedFrom?

```ts
inheritedFrom?: object;
```

Defined in: [packages/core/src/model.ts:499](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L499)

Original source record when this text was inherited.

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

### private?

```ts
private?: boolean;
```

Defined in: [packages/core/src/model.ts:497](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L497)

Whether the text is private authoring content.

***

### text

```ts
text: string;
```

Defined in: [packages/core/src/model.ts:495](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L495)

Authored prose.
