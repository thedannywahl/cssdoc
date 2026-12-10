# Interface: EntryLinkDiagnostic

Defined in: [packages/index/src/prose-projection.ts:170](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/prose-projection.ts#L170)

An invalid authored link and its path in an entry.

## Extends

- [`InvalidProseLink`](InvalidProseLink.md)

## Properties

### end

```ts
end: number;
```

Defined in: [packages/index/src/prose-projection.ts:64](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/prose-projection.ts#L64)

Exclusive offset of the invalid inline tag.

#### Inherited from

[`InvalidProseLink`](InvalidProseLink.md).[`end`](InvalidProseLink.md#end)

***

### error

```ts
error: string;
```

Defined in: [packages/index/src/prose-projection.ts:66](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/prose-projection.ts#L66)

Syntax or target error suitable for a diagnostic.

#### Inherited from

[`InvalidProseLink`](InvalidProseLink.md).[`error`](InvalidProseLink.md#error)

***

### path

```ts
path: string;
```

Defined in: [packages/index/src/prose-projection.ts:172](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/prose-projection.ts#L172)

Model path of the original prose body.

***

### start

```ts
start: number;
```

Defined in: [packages/index/src/prose-projection.ts:62](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/prose-projection.ts#L62)

Inclusive offset of the invalid inline tag.

#### Inherited from

[`InvalidProseLink`](InvalidProseLink.md).[`start`](InvalidProseLink.md#start)
