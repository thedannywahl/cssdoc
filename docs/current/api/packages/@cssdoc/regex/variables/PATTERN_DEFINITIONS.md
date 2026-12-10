# Variable: PATTERN\_DEFINITIONS

```ts
const PATTERN_DEFINITIONS: Record<string, UnifiedPatternDef>;
```

Defined in: [packages/regex/src/definitions/patterns.ts:29](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/regex/src/definitions/patterns.ts#L29)

Complete unified pattern definitions.
Sources and flags come from the canonical native declarations. Construction has no external
effects, so bundles that only use individual patterns can omit the registry and its fixtures.
