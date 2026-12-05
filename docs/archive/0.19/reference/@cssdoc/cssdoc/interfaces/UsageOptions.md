# Interface: UsageOptions

Defined in: [packages/providers/src/types.ts:266](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/providers/src/types.ts#L266)

Options that tune usage checks.

## Properties

### propertyPrefix?

```ts
propertyPrefix?: string;
```

Defined in: [packages/providers/src/types.ts:271](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/providers/src/types.ts#L271)

When set, a `var(--name)` whose name starts with this prefix but isn't a declared custom property
is flagged as unknown. Off by default, since consumed properties are often external tokens.
