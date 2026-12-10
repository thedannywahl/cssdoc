# Interface: InjectionGrammar

Defined in: [syntaxes/cssdoc/tmlanguage/src/index.ts:70](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/syntaxes/cssdoc/tmlanguage/src/index.ts#L70)

A TextMate injection grammar.

## Extended by

- [`InjectionLanguageRegistration`](InjectionLanguageRegistration.md)

## Properties

### $schema

```ts
$schema: string;
```

Defined in: [syntaxes/cssdoc/tmlanguage/src/index.ts:72](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/syntaxes/cssdoc/tmlanguage/src/index.ts#L72)

TextMate grammar schema URL.

***

### injectionSelector

```ts
injectionSelector: string;
```

Defined in: [syntaxes/cssdoc/tmlanguage/src/index.ts:78](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/syntaxes/cssdoc/tmlanguage/src/index.ts#L78)

Host scopes into which this grammar injects its patterns.

***

### name

```ts
name: string;
```

Defined in: [syntaxes/cssdoc/tmlanguage/src/index.ts:74](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/syntaxes/cssdoc/tmlanguage/src/index.ts#L74)

Human-readable grammar name.

***

### patterns

```ts
patterns: TmRule[];
```

Defined in: [syntaxes/cssdoc/tmlanguage/src/index.ts:80](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/syntaxes/cssdoc/tmlanguage/src/index.ts#L80)

Top-level TextMate patterns.

***

### repository

```ts
repository: Record<string, TmRule>;
```

Defined in: [syntaxes/cssdoc/tmlanguage/src/index.ts:82](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/syntaxes/cssdoc/tmlanguage/src/index.ts#L82)

Named rules referenced by the patterns.

***

### scopeName

```ts
scopeName: string;
```

Defined in: [syntaxes/cssdoc/tmlanguage/src/index.ts:76](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/syntaxes/cssdoc/tmlanguage/src/index.ts#L76)

Scope assigned to the injection grammar.
