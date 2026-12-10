# Interface: UnifiedPatternDef

Defined in: [packages/regex/src/types.ts:26](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/regex/src/types.ts#L26)

Pattern metadata derived from a native regex or literal syntax primitive.

## Properties

### captures?

```ts
captures?: Record<string, string>;
```

Defined in: [packages/regex/src/types.ts:50](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/regex/src/types.ts#L50)

Named capture groups and their descriptions

***

### composedFrom?

```ts
composedFrom?: string[];
```

Defined in: [packages/regex/src/types.ts:74](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/regex/src/types.ts#L74)

Related grammar fragments; descriptive metadata, not runtime composition.

***

### description

```ts
description: string;
```

Defined in: [packages/regex/src/types.ts:53](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/regex/src/types.ts#L53)

Human-readable description

***

### fixtures

```ts
fixtures: object;
```

Defined in: [packages/regex/src/types.ts:56](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/regex/src/types.ts#L56)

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
flags?: string;
```

Defined in: [packages/regex/src/types.ts:47](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/regex/src/types.ts#L47)

Flags from the native regex.

***

### grammarRelation?

```ts
grammarRelation?: "related" | "exact" | "fragment";
```

Defined in: [packages/regex/src/types.ts:32](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/regex/src/types.ts#L32)

Whether the pattern matches the production, a fragment, or a related heuristic.

***

### grammarRule?

```ts
grammarRule?: string;
```

Defined in: [packages/regex/src/types.ts:28](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/regex/src/types.ts#L28)

Related production name in the grammar identified by `grammarSource`.

***

### grammarSource?

```ts
grammarSource?: "css" | "cssdoc";
```

Defined in: [packages/regex/src/types.ts:30](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/regex/src/types.ts#L30)

Which grammar owns `grammarRule`.

***

### name

```ts
name: string;
```

Defined in: [packages/regex/src/types.ts:35](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/regex/src/types.ts#L35)

Export name (e.g., ALPHA, CSS_IDENTIFIER)

***

### regex?

```ts
regex?: RegExp;
```

Defined in: [packages/regex/src/types.ts:44](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/regex/src/types.ts#L44)

Canonical native regex; absent only for literal syntax primitives.

***

### relatedPatterns?

```ts
relatedPatterns?: string[];
```

Defined in: [packages/regex/src/types.ts:77](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/regex/src/types.ts#L77)

Related pattern names

***

### source

```ts
source: string;
```

Defined in: [packages/regex/src/types.ts:41](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/regex/src/types.ts#L41)

Raw pattern string (always present)

***

### tier

```ts
tier: 0 | 1 | 2 | 3 | 4;
```

Defined in: [packages/regex/src/types.ts:38](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/regex/src/types.ts#L38)

Tier level
