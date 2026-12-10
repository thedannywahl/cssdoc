# Interface: InjectionLanguageRegistration

Defined in: [syntaxes/cssdoc/tmlanguage/src/index.ts:86](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/syntaxes/cssdoc/tmlanguage/src/index.ts#L86)

A Shiki/VS Code registration: grammar + inject targets.

## Extends

- [`InjectionGrammar`](InjectionGrammar.md)

## Properties

### $schema

```ts
$schema: string;
```

Defined in: [syntaxes/cssdoc/tmlanguage/src/index.ts:72](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/syntaxes/cssdoc/tmlanguage/src/index.ts#L72)

TextMate grammar schema URL.

#### Inherited from

[`InjectionGrammar`](InjectionGrammar.md).[`$schema`](InjectionGrammar.md#schema)

***

### injectionSelector

```ts
injectionSelector: string;
```

Defined in: [syntaxes/cssdoc/tmlanguage/src/index.ts:78](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/syntaxes/cssdoc/tmlanguage/src/index.ts#L78)

Host scopes into which this grammar injects its patterns.

#### Inherited from

[`InjectionGrammar`](InjectionGrammar.md).[`injectionSelector`](InjectionGrammar.md#injectionselector)

***

### injectTo

```ts
injectTo: string[];
```

Defined in: [syntaxes/cssdoc/tmlanguage/src/index.ts:88](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/syntaxes/cssdoc/tmlanguage/src/index.ts#L88)

Host language scopes to register as injection targets.

***

### name

```ts
name: string;
```

Defined in: [syntaxes/cssdoc/tmlanguage/src/index.ts:74](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/syntaxes/cssdoc/tmlanguage/src/index.ts#L74)

Human-readable grammar name.

#### Inherited from

[`InjectionGrammar`](InjectionGrammar.md).[`name`](InjectionGrammar.md#name)

***

### patterns

```ts
patterns: TmRule[];
```

Defined in: [syntaxes/cssdoc/tmlanguage/src/index.ts:80](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/syntaxes/cssdoc/tmlanguage/src/index.ts#L80)

Top-level TextMate patterns.

#### Inherited from

[`InjectionGrammar`](InjectionGrammar.md).[`patterns`](InjectionGrammar.md#patterns)

***

### repository

```ts
repository: Record<string, TmRule>;
```

Defined in: [syntaxes/cssdoc/tmlanguage/src/index.ts:82](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/syntaxes/cssdoc/tmlanguage/src/index.ts#L82)

Named rules referenced by the patterns.

#### Inherited from

[`InjectionGrammar`](InjectionGrammar.md).[`repository`](InjectionGrammar.md#repository)

***

### scopeName

```ts
scopeName: string;
```

Defined in: [syntaxes/cssdoc/tmlanguage/src/index.ts:76](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/syntaxes/cssdoc/tmlanguage/src/index.ts#L76)

Scope assigned to the injection grammar.

#### Inherited from

[`InjectionGrammar`](InjectionGrammar.md).[`scopeName`](InjectionGrammar.md#scopename)
