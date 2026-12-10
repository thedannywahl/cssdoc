# Interface: CssDocProseLink

Defined in: [packages/core/src/prose/shared.ts:17](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/prose/shared.ts#L17)

A source-preserving inline link resolved in its original project context.

## Properties

### end

```ts
end: number;
```

Defined in: [packages/core/src/prose/shared.ts:21](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/prose/shared.ts#L21)

Exclusive UTF-16 offset of the tag within its prose text.

***

### label

```ts
label: string;
```

Defined in: [packages/core/src/prose/shared.ts:23](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/prose/shared.ts#L23)

Authored label or target display name.

***

### start

```ts
start: number;
```

Defined in: [packages/core/src/prose/shared.ts:19](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/prose/shared.ts#L19)

Inclusive UTF-16 offset of the tag within its prose text.

***

### status

```ts
status: "resolved" | "missing" | "ambiguous" | "unavailable";
```

Defined in: [packages/core/src/prose/shared.ts:27](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/prose/shared.ts#L27)

Resolution outcome.

***

### target

```ts
target: 
  | CssDocReference
  | {
  url: string;
};
```

Defined in: [packages/core/src/prose/shared.ts:25](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/prose/shared.ts#L25)

Portable reference or URL; output-specific hrefs aren't stored.
