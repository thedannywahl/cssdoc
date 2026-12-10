# Interface: BuildCustomMediaOptions

Defined in: [packages/core/src/custom-media.ts:46](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/custom-media.ts#L46)

Options for [buildCustomMediaDeclarations](../functions/buildCustomMediaDeclarations.md).

## Extended by

- [`CompileCustomMediaOptions`](CompileCustomMediaOptions.md)

## Properties

### resolveValue?

```ts
resolveValue?: (profile, refs) => string | boolean | undefined;
```

Defined in: [packages/core/src/custom-media.ts:52](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/custom-media.ts#L52)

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

Defined in: [packages/core/src/custom-media.ts:59](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/custom-media.ts#L59)

Sort declarations by profile name (default `true`) for stable output.
