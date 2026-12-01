# Variable: CSSDOC\_CONFIG\_FILENAMES

```ts
const CSSDOC_CONFIG_FILENAMES: readonly ["cssdoc.json", "cssdoc.jsonc"];
```

Defined in: [packages/config/src/CssDocConfigFile.ts:143](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/config/src/CssDocConfigFile.ts#L143)

The conventional file names loaders look for, in preference order. Both are parsed the same way
(JSON with comments); `.jsonc` just makes the comments explicit.
