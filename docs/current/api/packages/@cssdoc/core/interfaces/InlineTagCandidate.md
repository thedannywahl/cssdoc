# Interface: InlineTagCandidate

Defined in: [packages/core/src/inline.ts:59](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/inline.ts#L59)

An inline-tag-shaped token, whether or not its name is registered.

## Properties

### closed

```ts
closed: boolean;
```

Defined in: [packages/core/src/inline.ts:69](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/inline.ts#L69)

Whether the closing brace was found.

***

### end

```ts
end: number;
```

Defined in: [packages/core/src/inline.ts:63](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/inline.ts#L63)

Exclusive offset of the closing brace, or the end of incomplete input.

***

### name

```ts
name: string;
```

Defined in: [packages/core/src/inline.ts:67](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/inline.ts#L67)

Authored tag name, without the at sign.

***

### nameEnd

```ts
nameEnd: number;
```

Defined in: [packages/core/src/inline.ts:65](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/inline.ts#L65)

Exclusive offset of the tag name, including its at sign.

***

### start

```ts
start: number;
```

Defined in: [packages/core/src/inline.ts:61](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/inline.ts#L61)

Inclusive offset of the opening brace.
