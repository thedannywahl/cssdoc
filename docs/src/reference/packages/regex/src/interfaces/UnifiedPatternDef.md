# Interface: UnifiedPatternDef

Defined in: [packages/regex/src/types.ts:76](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/regex/src/types.ts#L76)

Unified pattern definition — combines ArkRegex, string, metadata, and fixtures.

## Properties

### captures?

```ts
captures?: Record<string, string>;
```

Defined in: [packages/regex/src/types.ts:100](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/regex/src/types.ts#L100)

Named capture groups and their descriptions

***

### composedFrom?

```ts
composedFrom?: string[];
```

Defined in: [packages/regex/src/types.ts:124](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/regex/src/types.ts#L124)

Names of patterns this composes

***

### description

```ts
description: string;
```

Defined in: [packages/regex/src/types.ts:103](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/regex/src/types.ts#L103)

Human-readable description

***

### fixtures

```ts
fixtures: object;
```

Defined in: [packages/regex/src/types.ts:106](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/regex/src/types.ts#L106)

Test fixtures

#### fails

```ts
fails: object[];
```

Inputs expected not to match the pattern.

#### passes

```ts
passes: object[];
```

Inputs expected to match the pattern.

***

### flags?

```ts
flags?: "v" | "u";
```

Defined in: [packages/regex/src/types.ts:97](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/regex/src/types.ts#L97)

Unicode flag: 'u' or 'v'

***

### grammarRelation?

```ts
grammarRelation?: "related" | "exact" | "fragment";
```

Defined in: [packages/regex/src/types.ts:82](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/regex/src/types.ts#L82)

Whether the pattern matches the production, a fragment, or a related heuristic.

***

### grammarRule?

```ts
grammarRule?: string;
```

Defined in: [packages/regex/src/types.ts:78](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/regex/src/types.ts#L78)

Related production name in the grammar identified by `grammarSource`.

***

### grammarSource?

```ts
grammarSource?: "css" | "cssdoc";
```

Defined in: [packages/regex/src/types.ts:80](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/regex/src/types.ts#L80)

Which grammar owns `grammarRule`.

***

### name

```ts
name: string;
```

Defined in: [packages/regex/src/types.ts:85](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/regex/src/types.ts#L85)

Export name (e.g., ALPHA, CSS_IDENTIFIER)

***

### regex?

```ts
regex?: Regex<string, RegexContext>;
```

Defined in: [packages/regex/src/types.ts:94](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/regex/src/types.ts#L94)

Compiled ArkRegex object (for type-safe direct use, optional for Tier 0)

***

### relatedPatterns?

```ts
relatedPatterns?: string[];
```

Defined in: [packages/regex/src/types.ts:127](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/regex/src/types.ts#L127)

Related pattern names

***

### source

```ts
source: string;
```

Defined in: [packages/regex/src/types.ts:91](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/regex/src/types.ts#L91)

Raw pattern string (always present)

***

### tier

```ts
tier: 0 | 1 | 2 | 3 | 4;
```

Defined in: [packages/regex/src/types.ts:88](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/regex/src/types.ts#L88)

Tier level
