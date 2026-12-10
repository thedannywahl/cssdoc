# Interface: ClassUsageSite

Defined in: [packages/embedded/src/class-usage.ts:25](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/embedded/src/class-usage.ts#L25)

Every class token found on one element — across `class`/`className`/`:class`/`class:name`.

## Properties

### elementName?

```ts
elementName?: string;
```

Defined in: [packages/embedded/src/class-usage.ts:27](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/embedded/src/class-usage.ts#L27)

The host tag name for the usage site, lowercased when available (e.g. `button`).

***

### tokens

```ts
tokens: ClassToken[];
```

Defined in: [packages/embedded/src/class-usage.ts:29](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/embedded/src/class-usage.ts#L29)

Class tokens found on this element.
