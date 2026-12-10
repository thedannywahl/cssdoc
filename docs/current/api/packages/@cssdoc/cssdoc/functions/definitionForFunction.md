# Function: definitionForFunction()

```ts
function definitionForFunction(name, index): Location | undefined;
```

Defined in: [packages/providers/src/definition.ts:46](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/providers/src/definition.ts#L46)

Locate a custom CSS function definition.

## Parameters

### name

`string`

Canonical custom-function name including its -- prefix.

### index

[`CssDocIndex`](../classes/CssDocIndex.md)

Index with source-backed function locations.

## Returns

[`Location`](../interfaces/Location.md) \| `undefined`

A file/span location when available; undefined does not establish a project-wide missing target.
