# Function: loadProjectInputs()

```ts
function loadProjectInputs(config, configuration?): ProjectInputs;
```

Defined in: [packages/config/src/project/inputs.ts:139](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/project/inputs.ts#L139)

Load the configured sources and providers without resolving inheritance or cross-source links.

## Parameters

### config

[`CssDocConfigFile`](../classes/CssDocConfigFile.md)

### configuration?

[`CssDocConfiguration`](../../core/classes/CssDocConfiguration.md) = `...`

## Returns

[`ProjectInputs`](../interfaces/ProjectInputs.md)
