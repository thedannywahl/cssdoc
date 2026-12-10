# Function: entriesForProject()

```ts
function entriesForProject(project): CssDocEntry[];
```

Defined in: [packages/index/src/public-model.ts:48](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/public-model.ts#L48)

Collect a project's records without silently publishing an incomplete project.

## Parameters

### project

[`ResolvedProject`](../interfaces/ResolvedProject.md)

Resolved project returned by the project loader.

## Returns

[`CssDocEntry`](../../core/interfaces/CssDocEntry.md)[]

Authoring entries, which still require public projection.
