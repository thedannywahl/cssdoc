# Interface: CssSource

Defined in: [packages/core/src/model.ts:346](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/model.ts#L346)

Where a record was authored, for source links. Positions are 1-based, matching PostCSS.

## Properties

### column?

```ts
column?: number;
```

Defined in: [packages/core/src/model.ts:352](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/model.ts#L352)

The 1-based column of the record's opening doc comment.

***

### file?

```ts
file?: string;
```

Defined in: [packages/core/src/model.ts:348](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/model.ts#L348)

The file the record was parsed from, when [ParseOptions.fileName](CompileCustomMediaOptions.md#filename) was supplied.

***

### line?

```ts
line?: number;
```

Defined in: [packages/core/src/model.ts:350](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/model.ts#L350)

The 1-based line of the record's opening doc comment.
