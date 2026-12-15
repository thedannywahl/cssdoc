# @cssdoc/embedded-estree

Resolve supported embedded CSS interpolations using an ESTree program supplied by the caller.
The program must come from the same source passed to the resolver and use UTF-16 offsets. This
package doesn't choose or load a JavaScript parser.

```ts
import { parseCssDocsFromSource } from "@cssdoc/embedded";
import { createEstreeInterpolationResolver } from "@cssdoc/embedded-estree";

const resolveInterpolations = createEstreeInterpolationResolver(program);
const entries = parseCssDocsFromSource(source, { host: "js", resolveInterpolations });
```

The resolver recognizes lexical string literals and interpolation-free template literals.
It leaves bindings dynamic when it finds a possible write, shadowing declaration, or dynamic scope.

For callers that don't already have an AST, the optional `@cssdoc/embedded-estree/babel` and
`@cssdoc/embedded-estree/oxc` subpaths parse the host source when the resolver runs. Install the
corresponding optional peer, `@babel/parser` or `oxc-parser`, and pass the host filename so the
adapter can select its syntax:

```ts
import { createOxcInterpolationResolver } from "@cssdoc/embedded-estree/oxc";

const resolveInterpolations = createOxcInterpolationResolver("component.tsx");
```

Parsing errors are thrown rather than treated as unresolved interpolations. The base entry point
remains parser-independent.
