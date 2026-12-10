# Interface: CssDocRecordSegment

Defined in: [packages/core/src/record-segments.ts:4](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/record-segments.ts#L4)

A documentation boundary and the stylesheet nodes that follow it.

## Properties

### comment

```ts
comment: Comment_;
```

Defined in: [packages/core/src/record-segments.ts:6](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/record-segments.ts#L6)

The source comment opening the record.

***

### name

```ts
name: string;
```

Defined in: [packages/core/src/record-segments.ts:8](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/record-segments.ts#L8)

The record name returned by the boundary recognizer.

***

### nodes

```ts
nodes: ChildNode[];
```

Defined in: [packages/core/src/record-segments.ts:10](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/core/src/record-segments.ts#L10)

Nodes belonging to the record, retaining enclosing at-rules.
