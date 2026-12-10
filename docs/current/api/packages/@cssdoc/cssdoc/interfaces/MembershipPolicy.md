# Interface: MembershipPolicy

Defined in: [packages/index/src/membership.ts:12](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/membership.ts#L12)

Policy for selecting a parent when explicit declarations conflict.

## Properties

### conflicts?

```ts
conflicts?: "unresolved" | "prefer-child" | "prefer-unique-parent";
```

Defined in: [packages/index/src/membership.ts:14](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/membership.ts#L14)

Select neither side, the child, or the sole parent-side claimant.

***

### reciprocity?

```ts
reciprocity?: "infer" | "require";
```

Defined in: [packages/index/src/membership.ts:16](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/index/src/membership.ts#L16)

Whether a missing reciprocal declaration is allowed.
