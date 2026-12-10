# Function: projectPublicInput()

```ts
function projectPublicInput(input): readonly CssDocEntry[];
```

Defined in: [packages/index/src/projection.ts:138](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/projection.ts#L138)

Project a single index or resolved multi-source project for an output adapter.

## Parameters

### input

  \| [`CssDocIndex`](../classes/CssDocIndex.md)
  \| [`ResolvedProject`](../interfaces/ResolvedProject.md)

Authoring index or project.

## Returns

readonly [`CssDocEntry`](../../core/interfaces/CssDocEntry.md)[]

Public entries in their original lookup context.
