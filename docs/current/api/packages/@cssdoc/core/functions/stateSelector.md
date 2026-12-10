# Function: stateSelector()

```ts
function stateSelector(state): string;
```

Defined in: [packages/core/src/state.ts:9](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/state.ts#L9)

Format a documented state's CSS selector.

## Parameters

### state

[`CssState`](../interfaces/CssState.md)

The state to format.

## Returns

`string`

Its authored selector or a selector derived from its kind and name.
