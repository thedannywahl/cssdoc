# Interface: SidebarItem

Defined in: [emitters/markdown/src/build.ts:50](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/markdown/src/build.ts#L50)

A `typedoc-vitepress-theme`-compatible sidebar node.

## Properties

### collapsed?

```ts
collapsed?: boolean;
```

Defined in: [emitters/markdown/src/build.ts:56](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/markdown/src/build.ts#L56)

Whether a node's children start collapsed.

***

### items?

```ts
items?: SidebarItem[];
```

Defined in: [emitters/markdown/src/build.ts:58](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/markdown/src/build.ts#L58)

Nested sidebar nodes, when present.

***

### link?

```ts
link?: string;
```

Defined in: [emitters/markdown/src/build.ts:54](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/markdown/src/build.ts#L54)

Page link, when the node links to a page.

***

### text

```ts
text: string;
```

Defined in: [emitters/markdown/src/build.ts:52](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/emitters/markdown/src/build.ts#L52)

Label displayed in the sidebar.
