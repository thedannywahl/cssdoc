# Interface: CssSource

Defined in: [packages/core/src/model.ts:363](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/model.ts#L363)

Where a record was authored, for source links. Positions are 1-based, matching PostCSS.

## Properties

### column?

```ts
column?: number;
```

Defined in: [packages/core/src/model.ts:369](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/model.ts#L369)

The 1-based column of the record's opening doc comment.

***

### file?

```ts
file?: string;
```

Defined in: [packages/core/src/model.ts:365](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/model.ts#L365)

The file the record was parsed from, when [ParseOptions.fileName](CompileCustomMediaOptions.md#filename) was supplied.

***

### line?

```ts
line?: number;
```

Defined in: [packages/core/src/model.ts:367](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/core/src/model.ts#L367)

The 1-based line of the record's opening doc comment.
