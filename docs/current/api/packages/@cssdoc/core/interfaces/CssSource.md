# Interface: CssSource

Defined in: [packages/core/src/model.ts:461](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L461)

Where a record was authored, for source links. Positions are 1-based, matching PostCSS.

## Properties

### column?

```ts
column?: number;
```

Defined in: [packages/core/src/model.ts:467](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L467)

The 1-based column of the record's opening doc comment.

***

### file?

```ts
file?: string;
```

Defined in: [packages/core/src/model.ts:463](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L463)

The file the record was parsed from, when [ParseOptions.fileName](CompileCustomMediaOptions.md#filename) was supplied.

***

### line?

```ts
line?: number;
```

Defined in: [packages/core/src/model.ts:465](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/model.ts#L465)

The 1-based line of the record's opening doc comment.
