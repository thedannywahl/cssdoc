# Function: matchSelectorSubject()

```ts
function matchSelectorSubject(
   subject, 
   selectors, 
   kind
): SelectorSubjectMatch;
```

Defined in: [packages/core/src/selector-normalization.ts:491](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/selector-normalization.ts#L491)

Check whether CSS selector ASTs contain a normalized selector subject.

## Parameters

### subject

`string`

One authored selector subject.

### selectors

readonly `string`[]

Rule selectors belonging to the record.

### kind

[`SelectorMemberKind`](../type-aliases/SelectorMemberKind.md)

The type of surface being matched.

## Returns

[`SelectorSubjectMatch`](../type-aliases/SelectorSubjectMatch.md)

A match, a confirmed absence, or unavailable for unsupported syntax.
