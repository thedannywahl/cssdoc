# Interface: MembershipClaim

Defined in: [packages/index/src/membership.ts:20](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/membership.ts#L20)

One authored membership claim with its source and resolved target when available.

## Properties

### owner

```ts
owner: RecordInfo;
```

Defined in: [packages/index/src/membership.ts:24](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/membership.ts#L24)

Record containing the declaration.

***

### providerId?

```ts
providerId?: string;
```

Defined in: [packages/index/src/membership.ts:32](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/membership.ts#L32)

Provider containing the owner, when applicable.

***

### resolution

```ts
resolution: 
  | RecordReferenceResolution
  | {
  status: "invalid";
};
```

Defined in: [packages/index/src/membership.ts:36](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/membership.ts#L36)

Target resolution, including unavailable and ambiguous outcomes.

***

### restricted

```ts
restricted: boolean;
```

Defined in: [packages/index/src/membership.ts:28](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/membership.ts#L28)

Whether this claim restricts the relationship.

***

### side

```ts
side: "parent" | "child";
```

Defined in: [packages/index/src/membership.ts:22](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/membership.ts#L22)

Whether the claim was authored by the child or the parent.

***

### sourceKey?

```ts
sourceKey?: string;
```

Defined in: [packages/index/src/membership.ts:30](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/membership.ts#L30)

Source key explicitly assigned to the owner.

***

### span?

```ts
span?: SourceSpan;
```

Defined in: [packages/index/src/membership.ts:34](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/membership.ts#L34)

Source range when the declaration can be located unambiguously.

***

### target

```ts
target: string;
```

Defined in: [packages/index/src/membership.ts:26](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/membership.ts#L26)

Authored target reference.
