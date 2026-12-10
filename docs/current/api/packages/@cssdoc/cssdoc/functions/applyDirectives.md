# Function: applyDirectives()

```ts
function applyDirectives(
   diagnostics, 
   source, 
   directiveSeverity?, 
   configuration?
): Diagnostic[];
```

Defined in: [packages/providers/src/directives.ts:433](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/providers/src/directives.ts#L433)

Drop diagnostics suppressed by directive comments in `source`, and add a `cssdoc-directive`
diagnostic for invalid rule names and any `cssdoc-expect-error` that matched nothing.

## Parameters

### diagnostics

[`Diagnostic`](../interfaces/Diagnostic.md)[]

The diagnostics to filter (author-side, with CSS spans).

### source

`string`

The CSS the diagnostics came from (the same text passed to the linter).

### directiveSeverity?

[`RuleSeverity`](../../core/type-aliases/RuleSeverity.md) = `...`

The configured severity for directive diagnostics.

### configuration?

[`CssDocConfiguration`](../../core/classes/CssDocConfiguration.md)

Effective tag vocabulary for scoped directive validation.

## Returns

[`Diagnostic`](../interfaces/Diagnostic.md)[]

The surviving diagnostics.
