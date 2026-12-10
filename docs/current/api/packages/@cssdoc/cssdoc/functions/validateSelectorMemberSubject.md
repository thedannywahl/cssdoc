# Function: validateSelectorMemberSubject()

```ts
function validateSelectorMemberSubject(subject, kind): "valid" | "invalid" | "unsupported";
```

Defined in: [packages/index/src/reference.ts:381](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/reference.ts#L381)

Classifies a selector-backed member subject without resolving it against a source index.

## Parameters

### subject

`string`

### kind

`"modifier"` \| `"state"` \| `"part"` \| `"wrapper"` \| `"pseudo-element"`

## Returns

`"valid"` \| `"invalid"` \| `"unsupported"`
