# Type Alias: ReferenceScope

```ts
type ReferenceScope = 
  | {
  kind: "workspace";
}
  | {
  kind: "source";
  sourceKey: string;
}
  | {
  kind: "provider";
  providerId: string;
  sourceKey?: string;
};
```

Defined in: [packages/core/src/reference.ts:25](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/reference.ts#L25)

Source or provider lookup scope for a record reference.

## Union Members

### Type Literal

```ts
{
  kind: "workspace";
}
```

#### kind

```ts
kind: "workspace";
```

Lookup across the consumer's workspace sources.

***

### Type Literal

```ts
{
  kind: "source";
  sourceKey: string;
}
```

#### kind

```ts
kind: "source";
```

Lookup in one workspace source.

#### sourceKey

```ts
sourceKey: string;
```

Portable key identifying the workspace source.

***

### Type Literal

```ts
{
  kind: "provider";
  providerId: string;
  sourceKey?: string;
}
```

#### kind

```ts
kind: "provider";
```

Lookup in a registered provider's sources.

#### providerId

```ts
providerId: string;
```

Consumer-side identifier of the provider.

#### sourceKey?

```ts
sourceKey?: string;
```

Optional portable key restricting the lookup to one provider source.
