# Interface: MembershipConfig

Defined in: [packages/config/src/config/types.ts:14](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/config/types.ts#L14)

Effective policies for resolving authored membership claims.

## Properties

### conflicts

```ts
conflicts: "unresolved" | "prefer-child" | "prefer-unique-parent";
```

Defined in: [packages/config/src/config/types.ts:16](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/config/types.ts#L16)

How to select a parent when child-side and parent-side claims conflict.

***

### reciprocity

```ts
reciprocity: "infer" | "require";
```

Defined in: [packages/config/src/config/types.ts:18](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/config/src/config/types.ts#L18)

Whether one-sided membership claims may infer their reciprocal edge.
