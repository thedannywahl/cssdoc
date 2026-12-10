# Function: compileRegex()

```ts
function compileRegex(def): Regex;
```

Defined in: [packages/regex/src/lib.ts:81](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/regex/src/lib.ts#L81)

Compile regex for a pattern.
Tier 0 patterns compile on-access from source; tier 1+ are precompiled.

## Parameters

### def

[`UnifiedPatternDef`](../interfaces/UnifiedPatternDef.md)

## Returns

`Regex`
