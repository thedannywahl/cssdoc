# Variable: CSSDOC\_CONFIG\_FILENAMES

```ts
const CSSDOC_CONFIG_FILENAMES: readonly ["cssdoc.json", "cssdoc.jsonc"];
```

Defined in: [packages/config/src/discovery.ts:8](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/discovery.ts#L8)

The conventional file names loaders look for, in preference order. Both are parsed the same way
(JSON with comments); `.jsonc` just makes the comments explicit.
