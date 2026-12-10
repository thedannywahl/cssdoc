# Interface: StructureCustomMediaRef

Defined in: [packages/core/src/custom-media.ts:30](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/custom-media.ts#L30)

One `@structure` selector that references a custom-media profile.

## Properties

### profile

```ts
profile: string;
```

Defined in: [packages/core/src/custom-media.ts:42](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/custom-media.ts#L42)

The custom-media profile token, e.g. `--top-nav`.

***

### record

```ts
record: string;
```

Defined in: [packages/core/src/custom-media.ts:38](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/custom-media.ts#L38)

The referenced record name, e.g. `nav`.

***

### recordKind?

```ts
recordKind?: CssRecordKind;
```

Defined in: [packages/core/src/custom-media.ts:40](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/custom-media.ts#L40)

The referenced record kind when authored in typed form.

***

### selector

```ts
selector: string;
```

Defined in: [packages/core/src/custom-media.ts:36](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/custom-media.ts#L36)

The raw selector, e.g. `@component nav (--top-nav)`.

***

### sourceKind

```ts
sourceKind: CssRecordKind;
```

Defined in: [packages/core/src/custom-media.ts:34](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/custom-media.ts#L34)

The source record kind.

***

### sourceRecord

```ts
sourceRecord: string;
```

Defined in: [packages/core/src/custom-media.ts:32](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/custom-media.ts#L32)

The source record that contains the `@structure` node.
