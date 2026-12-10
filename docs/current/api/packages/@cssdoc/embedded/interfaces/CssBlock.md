# Interface: CssBlock

Defined in: [packages/embedded/src/index.ts:162](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/embedded/src/index.ts#L162)

One embedded CSS region discovered in a host source.

## Properties

### css

```ts
css: string;
```

Defined in: [packages/embedded/src/index.ts:164](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/embedded/src/index.ts#L164)

The region's CSS text (interpolations masked).

***

### dialect

```ts
dialect: CssDialect;
```

Defined in: [packages/embedded/src/index.ts:168](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/embedded/src/index.ts#L168)

The region's stylesheet dialect (from a `lang` attribute, fence info-string, or `"css"`).

***

### host

```ts
host: EmbeddedHost;
```

Defined in: [packages/embedded/src/index.ts:166](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/embedded/src/index.ts#L166)

The host the region came from.

***

### start

```ts
start: object;
```

Defined in: [packages/embedded/src/index.ts:170](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/embedded/src/index.ts#L170)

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
