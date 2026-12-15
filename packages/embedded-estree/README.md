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

The initial resolver recognizes module-scope string literals and interpolation-free template
literals only when all references are direct embedded CSS interpolations. It leaves other bindings
dynamic, including shadowed, reassigned, and otherwise ambiguous names.
