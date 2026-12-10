# Function: recoverCssDocsFromSource()

```ts
function recoverCssDocsFromSource(source, opts?): EmbeddedRecoveryResult;
```

Defined in: [packages/embedded/src/index.ts:765](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/embedded/src/index.ts#L765)

Parse embedded CSS while reporting and recovering unfinished block comments.

## Parameters

### source

`string`

### opts?

[`EmbeddedOptions`](../interfaces/EmbeddedOptions.md) & [`ParseOptions`](../../core/interfaces/ParseOptions.md) = `{}`

## Returns

[`EmbeddedRecoveryResult`](../interfaces/EmbeddedRecoveryResult.md)
