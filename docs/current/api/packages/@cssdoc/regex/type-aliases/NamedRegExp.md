# Type Alias: NamedRegExp\<Names\>

```ts
type NamedRegExp<Names> = object & RegExp;
```

Defined in: [packages/regex/src/types.ts:18](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/regex/src/types.ts#L18)

A native regex whose exec method exposes a known set of named captures.

## Type Parameters

### Names

`Names` *extends* `string`

## Type Declaration

### exec()

```ts
exec(input): NamedRegExpExecArray<Names> | null;
```

Execute the native regex, returning typed captures or null when it doesn't match.

#### Parameters

##### input

`string`

#### Returns

`NamedRegExpExecArray`\<`Names`\> \| `null`
