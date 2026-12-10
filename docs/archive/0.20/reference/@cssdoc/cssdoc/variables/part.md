# Variable: part

```ts
const part: object;
```

Defined in: [packages/providers/src/aspects.ts:1278](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/providers/src/aspects.ts#L1278)

Providers for documented class-based parts.

## Type Declaration

### model()

```ts
model(index, naming?): Diagnostic[];
```

Check class-based part documentation and optional naming conventions.

#### Parameters

##### index

[`CssDocIndex`](../../index/classes/CssDocIndex.md)

##### naming?

[`ResolvedNaming`](../interfaces/ResolvedNaming.md)

#### Returns

[`Diagnostic`](../interfaces/Diagnostic.md)[]
