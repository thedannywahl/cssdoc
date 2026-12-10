# Interface: TargetedModifierRemarks

Defined in: [packages/index/src/targeted-remarks.ts:38](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/targeted-remarks.ts#L38)

Targeted modifier remarks resolved for rendering.

## Properties

### byModifier

```ts
byModifier: ReadonlyMap<string, readonly TargetedModifierRemark[]>;
```

Defined in: [packages/index/src/targeted-remarks.ts:40](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/targeted-remarks.ts#L40)

Guidance associated with each model modifier name.

***

### omitRecordRemarks

```ts
omitRecordRemarks: boolean;
```

Defined in: [packages/index/src/targeted-remarks.ts:42](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/targeted-remarks.ts#L42)

True when the effective record remarks were consumed by a valid targeted modifier remark.
