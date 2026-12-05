# Function: compileRegex()

```ts
function compileRegex(def): Regex;
```

Defined in: [packages/regex/src/lib.ts:80](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/regex/src/lib.ts#L80)

Compile regex for a pattern.
Tier 0 patterns compile on-access from source; tier 1+ are precompiled.

## Parameters

### def

[`UnifiedPatternDef`](../interfaces/UnifiedPatternDef.md)

## Returns

`Regex`
