# Interface: DirectiveHighlight

Defined in: [packages/providers/src/directives.ts:206](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/providers/src/directives.ts#L206)

Source range of a directive keyword or rule name.

## Properties

### end

```ts
end: number;
```

Defined in: [packages/providers/src/directives.ts:210](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/providers/src/directives.ts#L210)

Exclusive UTF-16 offset in the supplied CSS.

***

### role

```ts
role: "directive" | "directiveRule" | "directiveTag";
```

Defined in: [packages/providers/src/directives.ts:212](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/providers/src/directives.ts#L212)

Whether the range is the directive keyword, one rule entry, or a scoped tag.

***

### start

```ts
start: number;
```

Defined in: [packages/providers/src/directives.ts:208](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/providers/src/directives.ts#L208)

Inclusive UTF-16 offset in the supplied CSS.
