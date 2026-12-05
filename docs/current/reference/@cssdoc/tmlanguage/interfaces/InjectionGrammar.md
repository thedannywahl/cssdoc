# Interface: InjectionGrammar

Defined in: [syntaxes/cssdoc/tmlanguage/src/index.ts:67](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/syntaxes/cssdoc/tmlanguage/src/index.ts#L67)

A TextMate injection grammar.

## Extended by

- [`InjectionLanguageRegistration`](InjectionLanguageRegistration.md)

## Properties

### $schema

```ts
$schema: string;
```

Defined in: [syntaxes/cssdoc/tmlanguage/src/index.ts:69](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/syntaxes/cssdoc/tmlanguage/src/index.ts#L69)

TextMate grammar schema URL.

***

### injectionSelector

```ts
injectionSelector: string;
```

Defined in: [syntaxes/cssdoc/tmlanguage/src/index.ts:75](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/syntaxes/cssdoc/tmlanguage/src/index.ts#L75)

Host scopes into which this grammar injects its patterns.

***

### name

```ts
name: string;
```

Defined in: [syntaxes/cssdoc/tmlanguage/src/index.ts:71](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/syntaxes/cssdoc/tmlanguage/src/index.ts#L71)

Human-readable grammar name.

***

### patterns

```ts
patterns: TmRule[];
```

Defined in: [syntaxes/cssdoc/tmlanguage/src/index.ts:77](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/syntaxes/cssdoc/tmlanguage/src/index.ts#L77)

Top-level TextMate patterns.

***

### repository

```ts
repository: Record<string, TmRule>;
```

Defined in: [syntaxes/cssdoc/tmlanguage/src/index.ts:79](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/syntaxes/cssdoc/tmlanguage/src/index.ts#L79)

Named rules referenced by the patterns.

***

### scopeName

```ts
scopeName: string;
```

Defined in: [syntaxes/cssdoc/tmlanguage/src/index.ts:73](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/syntaxes/cssdoc/tmlanguage/src/index.ts#L73)

Scope assigned to the injection grammar.
