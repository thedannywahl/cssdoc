# Interface: StructureCustomMediaRef

Defined in: [packages/core/src/customMedia.ts:23](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/customMedia.ts#L23)

One `@structure` selector that references a custom-media profile.

## Properties

### profile

```ts
profile: string;
```

Defined in: [packages/core/src/customMedia.ts:35](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/customMedia.ts#L35)

The custom-media profile token, e.g. `--top-nav`.

***

### record

```ts
record: string;
```

Defined in: [packages/core/src/customMedia.ts:31](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/customMedia.ts#L31)

The referenced record name, e.g. `nav`.

***

### recordKind?

```ts
recordKind?: CssRecordKind;
```

Defined in: [packages/core/src/customMedia.ts:33](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/customMedia.ts#L33)

The referenced record kind when authored in typed form.

***

### selector

```ts
selector: string;
```

Defined in: [packages/core/src/customMedia.ts:29](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/customMedia.ts#L29)

The raw selector, e.g. `@component nav (--top-nav)`.

***

### sourceKind

```ts
sourceKind: CssRecordKind;
```

Defined in: [packages/core/src/customMedia.ts:27](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/customMedia.ts#L27)

The source record kind.

***

### sourceRecord

```ts
sourceRecord: string;
```

Defined in: [packages/core/src/customMedia.ts:25](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/customMedia.ts#L25)

The source record that contains the `@structure` node.
