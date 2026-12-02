# Interface: UnifiedPatternDef

Defined in: [packages/regex/src/types.ts:60](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/regex/src/types.ts#L60)

Unified pattern definition — combines ArkRegex, string, metadata, and fixtures.

## Properties

### captures?

```ts
captures?: Record<string, string>;
```

Defined in: [packages/regex/src/types.ts:80](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/regex/src/types.ts#L80)

Named capture groups and their descriptions

***

### composedFrom?

```ts
composedFrom?: string[];
```

Defined in: [packages/regex/src/types.ts:92](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/regex/src/types.ts#L92)

Names of patterns this composes

***

### description

```ts
description: string;
```

Defined in: [packages/regex/src/types.ts:83](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/regex/src/types.ts#L83)

Human-readable description

***

### fixtures

```ts
fixtures: object;
```

Defined in: [packages/regex/src/types.ts:86](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/regex/src/types.ts#L86)

Test fixtures

#### fails

```ts
fails: object[];
```

#### passes

```ts
passes: object[];
```

***

### flags?

```ts
flags?: "v" | "u";
```

Defined in: [packages/regex/src/types.ts:77](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/regex/src/types.ts#L77)

Unicode flag: 'u' or 'v'

***

### grammarRule?

```ts
grammarRule?: string;
```

Defined in: [packages/regex/src/types.ts:62](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/regex/src/types.ts#L62)

Grammar rule name from CssDoc.grammarkdown (primary key)

***

### name

```ts
name: string;
```

Defined in: [packages/regex/src/types.ts:65](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/regex/src/types.ts#L65)

Export name (e.g., ALPHA, CSS_IDENTIFIER)

***

### regex?

```ts
regex?: Regex<string, RegexContext>;
```

Defined in: [packages/regex/src/types.ts:74](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/regex/src/types.ts#L74)

Compiled ArkRegex object (for type-safe direct use, optional for Tier 0)

***

### relatedPatterns?

```ts
relatedPatterns?: string[];
```

Defined in: [packages/regex/src/types.ts:95](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/regex/src/types.ts#L95)

Related pattern names

***

### source

```ts
source: string;
```

Defined in: [packages/regex/src/types.ts:71](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/regex/src/types.ts#L71)

Raw pattern string (always present)

***

### tier

```ts
tier: 0 | 1 | 2 | 3 | 4;
```

Defined in: [packages/regex/src/types.ts:68](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/regex/src/types.ts#L68)

Tier level
