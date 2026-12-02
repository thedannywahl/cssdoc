# Interface: SidebarItem

Defined in: [emitters/markdown/src/build.ts:26](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/emitters/markdown/src/build.ts#L26)

A `typedoc-vitepress-theme`-compatible sidebar node.

## Properties

### collapsed?

```ts
collapsed?: boolean;
```

Defined in: [emitters/markdown/src/build.ts:32](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/emitters/markdown/src/build.ts#L32)

Whether a node's children start collapsed.

***

### items?

```ts
items?: SidebarItem[];
```

Defined in: [emitters/markdown/src/build.ts:34](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/emitters/markdown/src/build.ts#L34)

Nested sidebar nodes, when present.

***

### link?

```ts
link?: string;
```

Defined in: [emitters/markdown/src/build.ts:30](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/emitters/markdown/src/build.ts#L30)

Page link, when the node links to a page.

***

### text

```ts
text: string;
```

Defined in: [emitters/markdown/src/build.ts:28](https://github.com/thedannywahl/cssdoc/blob/v0.20.1/emitters/markdown/src/build.ts#L28)

Label displayed in the sidebar.
