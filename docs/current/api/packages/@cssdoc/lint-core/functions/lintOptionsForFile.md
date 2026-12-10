# Function: lintOptionsForFile()

```ts
function lintOptionsForFile(
   config, 
   filePath?, 
   host?
): LintOptions;
```

Defined in: [packages/lint-core/src/index.ts:240](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/lint-core/src/index.ts#L240)

Resolve one file's configuration and host overrides into lint options.

## Parameters

### config

[`LintPolicySource`](../interfaces/LintPolicySource.md)

Effective configuration and file-override resolver.

### filePath?

`string`

Source path, or undefined when the host has no filename.

### host?

`Omit`\<[`LintOptions`](../interfaces/LintOptions.md), 
  \| `"configuration"`
  \| `"modifierConvention"`
  \| `"structureIgnore"`
  \| `"ruleOptions"`\> & `object` = `{}`

Host options applied after file configuration.

## Returns

[`LintOptions`](../interfaces/LintOptions.md)

Options for the shared authoring lint pipeline.
