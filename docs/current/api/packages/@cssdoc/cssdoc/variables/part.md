# Variable: part

```ts
const part: object;
```

Defined in: [packages/providers/src/aspects.ts:358](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/providers/src/aspects.ts#L358)

Providers for documented class-based parts.

## Type Declaration

### model()

```ts
model(index, naming?): Diagnostic[];
```

Check class-based part documentation and optional naming conventions.

#### Parameters

##### index

[`CssDocIndex`](../classes/CssDocIndex.md)

##### naming?

[`ResolvedNaming`](../interfaces/ResolvedNaming.md)

#### Returns

[`Diagnostic`](../interfaces/Diagnostic.md)[]
