# Function: parseElementToken()

```ts
function parseElementToken(token): 
  | {
  kind: "any";
}
  | {
  alias: string;
  kind: "group";
  members: readonly string[];
}
  | {
  kind: "tag";
  name: string;
}
  | undefined;
```

Defined in: [packages/core/src/element.ts:19](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/element.ts#L19)

Parses one wildcard, element group, or element-name constraint.

## Parameters

### token

`string`

An element selection without a leading negation.

## Returns

  \| \{
  `kind`: `"any"`;
\}
  \| \{
  `alias`: `string`;
  `kind`: `"group"`;
  `members`: readonly `string`[];
\}
  \| \{
  `kind`: `"tag"`;
  `name`: `string`;
\}
  \| `undefined`

The parsed selection, or `undefined` if it is invalid.
