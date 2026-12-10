# Function: normalizeSelectorMemberSubject()

```ts
function normalizeSelectorMemberSubject(subject, kind): SelectorKey;
```

Defined in: [packages/index/src/reference.ts:373](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/reference.ts#L373)

Parses and normalizes a selector-backed member subject without resolving its source occurrence.

## Parameters

### subject

`string`

### kind

`"modifier"` \| `"state"` \| `"part"` \| `"wrapper"` \| `"pseudo-element"`

## Returns

[`SelectorKey`](../../core/selectors/type-aliases/SelectorKey.md)
