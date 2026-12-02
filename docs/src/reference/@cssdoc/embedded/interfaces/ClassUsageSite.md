# Interface: ClassUsageSite

Defined in: [packages/embedded/src/index.ts:416](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/embedded/src/index.ts#L416)

Every class token found on one element — across `class`/`className`/`:class`/`class:name`.

## Properties

### elementName?

```ts
elementName?: string;
```

Defined in: [packages/embedded/src/index.ts:418](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/embedded/src/index.ts#L418)

The host tag name for the usage site, lowercased when available (e.g. `button`).

***

### tokens

```ts
tokens: ClassToken[];
```

Defined in: [packages/embedded/src/index.ts:420](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/embedded/src/index.ts#L420)

Class tokens found on this element.
