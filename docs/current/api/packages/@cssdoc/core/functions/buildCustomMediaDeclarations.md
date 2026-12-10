# Function: buildCustomMediaDeclarations()

```ts
function buildCustomMediaDeclarations(entries, options?): string;
```

Defined in: [packages/core/src/custom-media.ts:133](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/custom-media.ts#L133)

Compile profile references found in `@structure` into CSS `@custom-media` declarations.

Profiles default to `true` so the declaration is valid CSS immediately:

`@custom-media --top-nav true;`

The resolver receives all references to each profile. An empty or whitespace-only string omits that
profile; an `undefined` result uses `true`. Declarations are sorted by profile by default.

## Parameters

### entries

readonly [`CssDocEntry`](../interfaces/CssDocEntry.md)[]

Records whose structure trees contain profile references.

### options?

[`BuildCustomMediaOptions`](../interfaces/BuildCustomMediaOptions.md) = `{}`

Profile value resolution and declaration ordering.

## Returns

`string`

CSS declarations with a trailing newline, or an empty string when none are emitted.
