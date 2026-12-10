# Interface: GrammarkdownGrammar

Defined in: [syntaxes/grammarkdown/tmlanguage/src/index.ts:43](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/syntaxes/grammarkdown/tmlanguage/src/index.ts#L43)

A grammarkdown TextMate grammar.

## Properties

### $schema

```ts
$schema: string;
```

Defined in: [syntaxes/grammarkdown/tmlanguage/src/index.ts:45](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/syntaxes/grammarkdown/tmlanguage/src/index.ts#L45)

TextMate grammar schema URL.

***

### fileTypes

```ts
fileTypes: string[];
```

Defined in: [syntaxes/grammarkdown/tmlanguage/src/index.ts:51](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/syntaxes/grammarkdown/tmlanguage/src/index.ts#L51)

File extensions associated with the grammar.

***

### name

```ts
name: string;
```

Defined in: [syntaxes/grammarkdown/tmlanguage/src/index.ts:47](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/syntaxes/grammarkdown/tmlanguage/src/index.ts#L47)

Human-readable grammar name.

***

### patterns

```ts
patterns: TmRule[];
```

Defined in: [syntaxes/grammarkdown/tmlanguage/src/index.ts:53](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/syntaxes/grammarkdown/tmlanguage/src/index.ts#L53)

Top-level TextMate patterns.

***

### repository

```ts
repository: Record<string, TmRule>;
```

Defined in: [syntaxes/grammarkdown/tmlanguage/src/index.ts:55](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/syntaxes/grammarkdown/tmlanguage/src/index.ts#L55)

Named rules referenced by the patterns.

***

### scopeName

```ts
scopeName: string;
```

Defined in: [syntaxes/grammarkdown/tmlanguage/src/index.ts:49](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/syntaxes/grammarkdown/tmlanguage/src/index.ts#L49)

Scope assigned to grammarkdown source.
