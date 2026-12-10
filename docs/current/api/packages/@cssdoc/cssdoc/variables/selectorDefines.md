# Variable: selectorDefines

```ts
const selectorDefines: (selectorText, selector) => boolean = matchesSelectorDefinition;
```

Defined in: [packages/providers/src/aspects.ts:78](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/providers/src/aspects.ts#L78)

Whether `selectorText` (the record's concatenated selectors) defines the modifier/part `selector`.

When `selector` starts with `.` the check is class-aware: literal class token match, then `class`
attribute selectors evaluated with their CSS operator semantics (`*=` substring, `$=` suffix,
`~=`/`=` exact word; `^=` is intentionally excluded as it anchors to the base class).

Simple attribute selectors use CSS-tree identity matching before falling back to an exact substring
check. Other selector forms retain the exact-substring behavior.

## Parameters

### selectorText

`string`

### selector

`string`

## Returns

`boolean`
