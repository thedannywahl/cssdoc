# Function: validateRuleNames()

```ts
function validateRuleNames(rules, path): void;
```

Defined in: [packages/providers/src/types.ts:173](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/providers/src/types.ts#L173)

Validate rule names in a host-provided option map.

## Parameters

### rules

`Readonly`\<`Record`\<`string`, `unknown`\>\>

Rule names to validate.

### path

`string`

Option path to include in errors.

## Returns

`void`

## Throws

If a rule isn't in the catalog.
