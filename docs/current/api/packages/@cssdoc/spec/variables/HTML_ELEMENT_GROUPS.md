# Variable: HTML\_ELEMENT\_GROUPS

```ts
const HTML_ELEMENT_GROUPS: Readonly<Record<string, readonly string[]>>;
```

Defined in: [packages/spec/src/index.ts:412](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/packages/spec/src/index.ts#L412)

MDN-style HTML element group aliases used by `@element` declarations.

Keys are kebab-cased aliases; values are the concrete HTML element names in that group.
This is a versioned local snapshot (not live-fetched at runtime) so parsing/linting is deterministic.
The obsolete-and-deprecated group intentionally preserves historical names, including names absent
from the current webref element list.
