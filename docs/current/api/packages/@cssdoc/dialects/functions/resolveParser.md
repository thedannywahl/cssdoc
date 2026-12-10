# Function: resolveParser()

```ts
function resolveParser(dialect): CssParse;
```

Defined in: [packages/dialects/src/index.ts:46](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/dialects/src/index.ts#L46)

Select a PostCSS-compatible stylesheet parser for the requested dialect.

The returned parser reads syntax without compiling mixins, variables, or preprocessor features.
Sass-labeled inputs use the SCSS parser; indented Sass errors receive an explanatory message.
The default CSS parser is used for css. This function performs no I/O.

## Parameters

### dialect

[`CssDialect`](../type-aliases/CssDialect.md)

css, scss, sass, or less.

## Returns

[`CssParse`](../type-aliases/CssParse.md)

A parse callback suitable for core, index, and lint parse options.

## Throws

When the returned callback encounters invalid syntax; selecting a parser itself does not parse.
