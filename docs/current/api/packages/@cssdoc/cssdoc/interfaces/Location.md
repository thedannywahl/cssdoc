# Interface: Location

Defined in: [packages/index/src/model-types.ts:72](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/model-types.ts#L72)

A location: a source range, optionally in a named file.

## Properties

### file?

```ts
file?: string;
```

Defined in: [packages/index/src/model-types.ts:74](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/model-types.ts#L74)

Source filename, when known.

***

### span

```ts
span: SourceSpan;
```

Defined in: [packages/index/src/model-types.ts:76](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/model-types.ts#L76)

Range within the source.
