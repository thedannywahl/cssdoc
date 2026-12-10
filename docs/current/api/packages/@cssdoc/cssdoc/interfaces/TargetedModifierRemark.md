# Interface: TargetedModifierRemark

Defined in: [packages/index/src/targeted-remarks.ts:24](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/targeted-remarks.ts#L24)

Targeted deprecation or alias guidance preserved from a remarks block.

## Properties

### kind

```ts
kind: "deprecation" | "alias";
```

Defined in: [packages/index/src/targeted-remarks.ts:26](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/targeted-remarks.ts#L26)

Relationship that the remark describes.

***

### links?

```ts
links?: readonly CssDocProseLink[];
```

Defined in: [packages/index/src/targeted-remarks.ts:32](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/targeted-remarks.ts#L32)

Resolved links within the authored prose.

***

### mode

```ts
mode: "plain" | "markdown";
```

Defined in: [packages/index/src/targeted-remarks.ts:30](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/targeted-remarks.ts#L30)

Effective prose interpretation.

***

### span

```ts
span: object;
```

Defined in: [packages/index/src/targeted-remarks.ts:34](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/targeted-remarks.ts#L34)

Source range used to keep this remark out of record-level sections.

#### end

```ts
end: number;
```

#### start

```ts
start: number;
```

***

### text

```ts
text: string;
```

Defined in: [packages/index/src/targeted-remarks.ts:28](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/targeted-remarks.ts#L28)

Authored prose body.
