# Type Alias: ReferenceParseResult

```ts
type ReferenceParseResult = 
  | {
  ok: true;
  reference: CssDocReference;
}
  | {
  error: "invalid-reference" | "invalid-source-key" | "invalid-provider-id";
  ok: false;
};
```

Defined in: [packages/core/src/reference.ts:82](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/reference.ts#L82)

Result of parsing a record reference.

## Union Members

### Type Literal

```ts
{
  ok: true;
  reference: CssDocReference;
}
```

#### ok

```ts
ok: true;
```

True when the reference framing and identity syntax are valid.

#### reference

```ts
reference: CssDocReference;
```

Parsed reference with its authored member subject preserved.

***

### Type Literal

```ts
{
  error: "invalid-reference" | "invalid-source-key" | "invalid-provider-id";
  ok: false;
}
```

#### error

```ts
error: "invalid-reference" | "invalid-source-key" | "invalid-provider-id";
```

Invalid reference syntax, source key, or provider identifier.

#### ok

```ts
ok: false;
```

False when the reference cannot be parsed.
