# Interface: StructureCustomMediaRef

Defined in: [packages/core/src/customMedia.ts:16](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/core/src/customMedia.ts#L16)

One `@structure` selector that references a custom-media profile.

## Properties

### profile

```ts
profile: string;
```

Defined in: [packages/core/src/customMedia.ts:28](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/core/src/customMedia.ts#L28)

The custom-media profile token, e.g. `--top-nav`.

***

### record

```ts
record: string;
```

Defined in: [packages/core/src/customMedia.ts:24](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/core/src/customMedia.ts#L24)

The referenced record name, e.g. `nav`.

***

### recordKind?

```ts
recordKind?: CssRecordKind;
```

Defined in: [packages/core/src/customMedia.ts:26](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/core/src/customMedia.ts#L26)

The referenced record kind when authored in typed form.

***

### selector

```ts
selector: string;
```

Defined in: [packages/core/src/customMedia.ts:22](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/core/src/customMedia.ts#L22)

The raw selector, e.g. `@component nav (--top-nav)`.

***

### sourceKind

```ts
sourceKind: CssRecordKind;
```

Defined in: [packages/core/src/customMedia.ts:20](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/core/src/customMedia.ts#L20)

The source record kind.

***

### sourceRecord

```ts
sourceRecord: string;
```

Defined in: [packages/core/src/customMedia.ts:18](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/core/src/customMedia.ts#L18)

The source record that contains the `@structure` node.
