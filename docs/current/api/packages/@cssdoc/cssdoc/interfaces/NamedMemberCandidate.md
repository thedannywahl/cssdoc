# Interface: NamedMemberCandidate

Defined in: [packages/index/src/reference-types.ts:177](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/reference-types.ts#L177)

One named member and the record that owns it.

## Properties

### kind

```ts
kind: ReferenceMemberKind;
```

Defined in: [packages/index/src/reference-types.ts:181](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/reference-types.ts#L181)

Member type from the authored reference.

***

### member

```ts
member: 
  | CssPart
  | CssSlot
  | CssPropertyDeclared
  | CssFunction
  | CssAnimation
  | CssLayer
  | CssTokenConsumed;
```

Defined in: [packages/index/src/reference-types.ts:183](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/reference-types.ts#L183)

The matching modeled surface.

***

### record

```ts
record: ReferenceCandidate;
```

Defined in: [packages/index/src/reference-types.ts:179](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/reference-types.ts#L179)

Owning record and its source provenance.

***

### span?

```ts
span?: SourceSpan;
```

Defined in: [packages/index/src/reference-types.ts:192](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/reference-types.ts#L192)

Source range of this occurrence, when supplied.
