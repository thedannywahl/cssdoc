# Interface: InlineTag

Defined in: [packages/core/src/inline.ts:41](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/inline.ts#L41)

A recognized inline tag, with UTF-16 offsets relative to the scanned text.

## Properties

### closed

```ts
closed: boolean;
```

Defined in: [packages/core/src/inline.ts:51](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/inline.ts#L51)

Whether the closing brace was found.

***

### end

```ts
end: number;
```

Defined in: [packages/core/src/inline.ts:45](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/inline.ts#L45)

Exclusive offset of the closing brace, or the end of incomplete input.

***

### metadata?

```ts
metadata?: CssDocInlineMetadataOptions;
```

Defined in: [packages/core/src/inline.ts:55](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/inline.ts#L55)

Configured metadata grammar when this is a custom inline tag in a header.

***

### nameEnd

```ts
nameEnd: number;
```

Defined in: [packages/core/src/inline.ts:47](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/inline.ts#L47)

Exclusive offset of the tag name, including its at sign.

***

### separator?

```ts
separator?: number;
```

Defined in: [packages/core/src/inline.ts:53](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/inline.ts#L53)

Offset of the top-level link label separator, when present.

***

### start

```ts
start: number;
```

Defined in: [packages/core/src/inline.ts:43](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/inline.ts#L43)

Inclusive offset of the opening brace.

***

### tag

```ts
tag: string;
```

Defined in: [packages/core/src/inline.ts:49](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/inline.ts#L49)

Canonical tag name, without the at sign.
