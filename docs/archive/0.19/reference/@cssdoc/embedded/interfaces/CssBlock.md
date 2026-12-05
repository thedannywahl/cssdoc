# Interface: CssBlock

Defined in: [packages/embedded/src/index.ts:37](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/embedded/src/index.ts#L37)

One embedded CSS region discovered in a host source.

## Properties

### css

```ts
css: string;
```

Defined in: [packages/embedded/src/index.ts:39](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/embedded/src/index.ts#L39)

The region's CSS text (interpolations masked).

***

### dialect

```ts
dialect: CssDialect;
```

Defined in: [packages/embedded/src/index.ts:43](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/embedded/src/index.ts#L43)

The region's stylesheet dialect (from a `lang` attribute, fence info-string, or `"css"`).

***

### host

```ts
host: EmbeddedHost;
```

Defined in: [packages/embedded/src/index.ts:41](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/embedded/src/index.ts#L41)

The host the region came from.

***

### start

```ts
start: object;
```

Defined in: [packages/embedded/src/index.ts:45](https://github.com/thedannywahl/cssdoc/blob/v0.19.0/packages/embedded/src/index.ts#L45)

Where the region begins in the source.

#### column

```ts
column: number;
```

#### line

```ts
line: number;
```

#### offset

```ts
offset: number;
```
