# Type Alias: InlineLinkResult

```ts
type InlineLinkResult = 
  | {
  label?: string;
  ok: true;
  target: {
     kind: "reference" | "url";
     value: string;
  };
}
  | {
  error: "incomplete" | "missing-target" | "invalid-url" | "invalid-label";
  ok: false;
};
```

Defined in: [packages/core/src/inline.ts:73](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/inline.ts#L73)

A parsed link, or an explicit reason its syntax cannot be interpreted.

## Union Members

### Type Literal

```ts
{
  label?: string;
  ok: true;
  target: {
     kind: "reference" | "url";
     value: string;
  };
}
```

#### label?

```ts
label?: string;
```

Plain-text link label, when supplied.

#### ok

```ts
ok: true;
```

True when the link target and label have valid syntax.

#### target

```ts
target: object;
```

Parsed target, without resolving record references.

##### target.kind

```ts
kind: "reference" | "url";
```

Whether the target is a record reference or a URL.

##### target.value

```ts
value: string;
```

Authored reference or decoded URL.

***

### Type Literal

```ts
{
  error: "incomplete" | "missing-target" | "invalid-url" | "invalid-label";
  ok: false;
}
```

#### error

```ts
error: "incomplete" | "missing-target" | "invalid-url" | "invalid-label";
```

Syntax or URL-policy failure that prevented parsing.

#### ok

```ts
ok: false;
```

False when the link cannot be interpreted.
