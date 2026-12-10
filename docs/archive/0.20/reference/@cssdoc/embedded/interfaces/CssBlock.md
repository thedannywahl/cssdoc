# Interface: CssBlock

Defined in: [packages/embedded/src/index.ts:73](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/embedded/src/index.ts#L73)

One embedded CSS region discovered in a host source.

## Properties

### css

```ts
css: string;
```

Defined in: [packages/embedded/src/index.ts:75](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/embedded/src/index.ts#L75)

The region's CSS text (interpolations masked).

***

### dialect

```ts
dialect: CssDialect;
```

Defined in: [packages/embedded/src/index.ts:79](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/embedded/src/index.ts#L79)

The region's stylesheet dialect (from a `lang` attribute, fence info-string, or `"css"`).

***

### host

```ts
host: EmbeddedHost;
```

Defined in: [packages/embedded/src/index.ts:77](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/embedded/src/index.ts#L77)

The host the region came from.

***

### start

```ts
start: object;
```

Defined in: [packages/embedded/src/index.ts:81](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/packages/embedded/src/index.ts#L81)

Region start: 1-based line, 0-based column, and 0-based UTF-16 offset in the host source.

#### column

```ts
column: number;
```

0-based column number.

#### line

```ts
line: number;
```

1-based line number.

#### offset

```ts
offset: number;
```

0-based UTF-16 offset in the host source.
