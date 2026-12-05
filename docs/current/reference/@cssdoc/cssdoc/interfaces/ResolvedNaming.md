# Interface: ResolvedNaming

Defined in: [packages/providers/src/types.ts:315](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/providers/src/types.ts#L315)

A [NamingRules](NamingRules.md) compiled to regexes (custom patterns compiled from their source).

## Properties

### component?

```ts
component?: RegExp;
```

Defined in: [packages/providers/src/types.ts:317](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/providers/src/types.ts#L317)

Pattern for component base-class names, when configured.

***

### part?

```ts
part?: RegExp;
```

Defined in: [packages/providers/src/types.ts:319](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/providers/src/types.ts#L319)

Pattern for part names, when configured.
