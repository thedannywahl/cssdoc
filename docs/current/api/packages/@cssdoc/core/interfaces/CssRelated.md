# Interface: CssRelated

Defined in: [packages/core/src/model.ts:404](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L404)

A related component cross-reference (`@related`).

## Properties

### description?

```ts
description?: string;
```

Defined in: [packages/core/src/model.ts:408](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L408)

Prose from the `@related` tag, when authored.

***

### inheritedFrom?

```ts
inheritedFrom?: object;
```

Defined in: [packages/core/src/model.ts:412](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L412)

Original source record when this relation was inherited.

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

### name

```ts
name: string;
```

Defined in: [packages/core/src/model.ts:406](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L406)

The related record's name, e.g. `card`.

***

### private?

```ts
private?: boolean;
```

Defined in: [packages/core/src/model.ts:410](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L410)

Whether this relation is private authoring content.
