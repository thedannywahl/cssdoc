# Interface: BuildCustomMediaOptions

Defined in: [packages/core/src/customMedia.ts:39](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/customMedia.ts#L39)

Options for [buildCustomMediaDeclarations](../functions/buildCustomMediaDeclarations.md).

## Extended by

- [`CompileCustomMediaOptions`](CompileCustomMediaOptions.md)

## Properties

### resolveValue?

```ts
resolveValue?: (profile, refs) => string | boolean | undefined;
```

Defined in: [packages/core/src/customMedia.ts:45](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/customMedia.ts#L45)

Resolve each profile's declaration value. Defaults to `true`.

Return a media query list string (for example `(width >= 64rem)`), `true`, or `false`.

#### Parameters

##### profile

`string`

##### refs

readonly [`StructureCustomMediaRef`](StructureCustomMediaRef.md)[]

#### Returns

`string` \| `boolean` \| `undefined`

***

### sort?

```ts
sort?: boolean;
```

Defined in: [packages/core/src/customMedia.ts:52](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/customMedia.ts#L52)

Sort declarations by profile name (default `true`) for stable output.
