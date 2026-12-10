# Interface: DirectiveTagCompletion

Defined in: [packages/providers/src/directives.ts:129](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/providers/src/directives.ts#L129)

A completion position inside a scoped directive's tag list.

## Properties

### end

```ts
end: number;
```

Defined in: [packages/providers/src/directives.ts:133](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/providers/src/directives.ts#L133)

Exclusive source offset of the tag being edited.

***

### start

```ts
start: number;
```

Defined in: [packages/providers/src/directives.ts:131](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/providers/src/directives.ts#L131)

Inclusive source offset of the tag being edited.

***

### tags

```ts
tags: string[];
```

Defined in: [packages/providers/src/directives.ts:135](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/providers/src/directives.ts#L135)

Valid canonical tag names, including `@` when the author typed it.
