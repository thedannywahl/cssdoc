# Interface: InjectionLanguageRegistration

Defined in: [syntaxes/cssdoc/tmlanguage/src/index.ts:83](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/syntaxes/cssdoc/tmlanguage/src/index.ts#L83)

A Shiki/VS Code registration: grammar + inject targets.

## Extends

- [`InjectionGrammar`](InjectionGrammar.md)

## Properties

### $schema

```ts
$schema: string;
```

Defined in: [syntaxes/cssdoc/tmlanguage/src/index.ts:69](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/syntaxes/cssdoc/tmlanguage/src/index.ts#L69)

TextMate grammar schema URL.

#### Inherited from

[`InjectionGrammar`](InjectionGrammar.md).[`$schema`](InjectionGrammar.md#schema)

***

### injectionSelector

```ts
injectionSelector: string;
```

Defined in: [syntaxes/cssdoc/tmlanguage/src/index.ts:75](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/syntaxes/cssdoc/tmlanguage/src/index.ts#L75)

Host scopes into which this grammar injects its patterns.

#### Inherited from

[`InjectionGrammar`](InjectionGrammar.md).[`injectionSelector`](InjectionGrammar.md#injectionselector)

***

### injectTo

```ts
injectTo: string[];
```

Defined in: [syntaxes/cssdoc/tmlanguage/src/index.ts:85](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/syntaxes/cssdoc/tmlanguage/src/index.ts#L85)

Host language scopes to register as injection targets.

***

### name

```ts
name: string;
```

Defined in: [syntaxes/cssdoc/tmlanguage/src/index.ts:71](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/syntaxes/cssdoc/tmlanguage/src/index.ts#L71)

Human-readable grammar name.

#### Inherited from

[`InjectionGrammar`](InjectionGrammar.md).[`name`](InjectionGrammar.md#name)

***

### patterns

```ts
patterns: TmRule[];
```

Defined in: [syntaxes/cssdoc/tmlanguage/src/index.ts:77](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/syntaxes/cssdoc/tmlanguage/src/index.ts#L77)

Top-level TextMate patterns.

#### Inherited from

[`InjectionGrammar`](InjectionGrammar.md).[`patterns`](InjectionGrammar.md#patterns)

***

### repository

```ts
repository: Record<string, TmRule>;
```

Defined in: [syntaxes/cssdoc/tmlanguage/src/index.ts:79](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/syntaxes/cssdoc/tmlanguage/src/index.ts#L79)

Named rules referenced by the patterns.

#### Inherited from

[`InjectionGrammar`](InjectionGrammar.md).[`repository`](InjectionGrammar.md#repository)

***

### scopeName

```ts
scopeName: string;
```

Defined in: [syntaxes/cssdoc/tmlanguage/src/index.ts:73](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/syntaxes/cssdoc/tmlanguage/src/index.ts#L73)

Scope assigned to the injection grammar.

#### Inherited from

[`InjectionGrammar`](InjectionGrammar.md).[`scopeName`](InjectionGrammar.md#scopename)
