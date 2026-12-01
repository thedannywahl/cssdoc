# Interface: UsageOptions

Defined in: [packages/providers/src/types.ts:265](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/providers/src/types.ts#L265)

Options that tune usage checks.

## Properties

### propertyPrefix?

```ts
propertyPrefix?: string;
```

Defined in: [packages/providers/src/types.ts:270](https://github.com/thedannywahl/cssdoc/blob/v0.18.1/packages/providers/src/types.ts#L270)

When set, a `var(--name)` whose name starts with this prefix but isn't a declared custom property
is flagged as unknown. Off by default, since consumed properties are often external tokens.
