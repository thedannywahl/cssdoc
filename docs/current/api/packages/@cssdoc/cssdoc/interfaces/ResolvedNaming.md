# Interface: ResolvedNaming

Defined in: [packages/providers/src/types.ts:359](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/providers/src/types.ts#L359)

A [NamingRules](NamingRules.md) compiled to regexes (custom patterns compiled from their source).

## Properties

### component?

```ts
component?: RegExp;
```

Defined in: [packages/providers/src/types.ts:361](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/providers/src/types.ts#L361)

Pattern for component base-class names, when configured.

***

### part?

```ts
part?: RegExp;
```

Defined in: [packages/providers/src/types.ts:363](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/providers/src/types.ts#L363)

Pattern for part names, when configured.
