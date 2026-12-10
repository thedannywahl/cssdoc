# Interface: CssDocReference

Defined in: [packages/core/src/reference.ts:65](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/reference.ts#L65)

A source-preserving structured record reference.

## Properties

### kind?

```ts
kind?: CssRecordKind;
```

Defined in: [packages/core/src/reference.ts:69](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/reference.ts#L69)

Optional record-kind qualifier.

***

### member?

```ts
member?: object;
```

Defined in: [packages/core/src/reference.ts:73](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/reference.ts#L73)

Optional typed member and its authored CSS subject, including surrounding whitespace.

#### kind

```ts
kind: ReferenceMemberKind;
```

Surface type selected by the reference.

#### subject

```ts
subject: string;
```

Authored CSS subject, including surrounding whitespace.

***

### name

```ts
name: string;
```

Defined in: [packages/core/src/reference.ts:71](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/reference.ts#L71)

Canonical record name.

***

### scope

```ts
scope: ReferenceScope;
```

Defined in: [packages/core/src/reference.ts:67](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/reference.ts#L67)

Lookup scope, independent of the current machine's file paths.
