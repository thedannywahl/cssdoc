# Function: createProjectLoader()

```ts
function createProjectLoader(): ProjectLoader;
```

Defined in: [packages/config/src/project/load.ts:148](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/project/load.ts#L148)

Create a project loader that reuses unchanged source parses.

Discovery, provider resolution, and cross-source resolution are rerun for each call. Optional
source overrides use absolute paths and apply only to discovered sources. Call `forgetOverride`
when a live source closes to release its cached text and index.
Callers should reload the config after its file or any inherited layer changes.

## Returns

[`ProjectLoader`](../interfaces/ProjectLoader.md)

A loader whose bounded cache is private to the caller.
