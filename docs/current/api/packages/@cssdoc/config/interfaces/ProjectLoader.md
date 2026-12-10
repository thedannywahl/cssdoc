# Interface: ProjectLoader()

Defined in: [packages/config/src/project/load.ts:157](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/project/load.ts#L157)

A project loader with explicit cleanup for cached live document overrides.

```ts
ProjectLoader(config, overrides?): CssDocProject;
```

Defined in: [packages/config/src/project/load.ts:158](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/project/load.ts#L158)

A project loader with explicit cleanup for cached live document overrides.

## Parameters

### config

[`CssDocConfigFile`](../classes/CssDocConfigFile.md)

### overrides?

`ReadonlyMap`\<`string`, `string`\>

## Returns

[`CssDocProject`](CssDocProject.md)

## Properties

### forgetOverride

```ts
forgetOverride: (path) => void;
```

Defined in: [packages/config/src/project/load.ts:160](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/project/load.ts#L160)

Release one cached override when its document closes.

#### Parameters

##### path

`string`

#### Returns

`void`
