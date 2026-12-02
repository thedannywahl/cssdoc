# Variable: RECORD\_TAGS

```ts
const RECORD_TAGS: Record<string, CssRecordKind>;
```

Defined in: [packages/core/src/grammar.ts:124](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/core/src/grammar.ts#L124)

The record-opening tags and the [CssRecordKind](../type-aliases/CssRecordKind.md) each selects, as the default boundary map.
`@name` and legacy `@rule` are aliases for `@component`. A [CssDocConfiguration](../classes/CssDocConfiguration.md) may add
more record tags.
