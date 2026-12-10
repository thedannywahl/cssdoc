# Function: isExampleHeader()

```ts
function isExampleHeader(header): boolean;
```

Defined in: [packages/core/src/grammar/examples.ts:26](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/grammar/examples.ts#L26)

Check whether an example header contains valid labels and privacy metadata.

## Parameters

### header

`string`

The text between `@example` and its divider.

## Returns

`boolean`

Whether the header conforms to the example grammar.
