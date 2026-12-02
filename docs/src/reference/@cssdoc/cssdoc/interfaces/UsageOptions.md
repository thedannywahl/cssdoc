# Interface: UsageOptions

Defined in: [packages/providers/src/types.ts:284](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/providers/src/types.ts#L284)

Options that tune usage checks.

## Properties

### propertyPrefix?

```ts
propertyPrefix?: string;
```

Defined in: [packages/providers/src/types.ts:289](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/providers/src/types.ts#L289)

When set, a `var(--name)` whose name starts with this prefix but isn't a declared custom property
is flagged as unknown. Off by default, since consumed properties are often external tokens.
