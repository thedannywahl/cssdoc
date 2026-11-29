// Regenerate cssdoc.injection.tmLanguage.json from the built grammar builder. VS Code's
// contributes.grammars needs a physical file, so we emit one from @cssdoc/spec's vocabulary; the
// tests assert the committed file stays in sync. Run after building: `pnpm --filter @cssdoc/tmlanguage build && … generate`.
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { buildAtRuleInjectionGrammar, buildInjectionGrammar } from "../dist/index.mjs";

/** Destination for the generated CSSDoc injection grammar. */
const out = fileURLToPath(new URL("../cssdoc.injection.tmLanguage.json", import.meta.url));
writeFileSync(out, `${JSON.stringify(buildInjectionGrammar(), null, 2)}\n`);
console.log(`Wrote ${out}`);

/** Destination for the generated at-rule injection grammar. */
const atRuleOut = fileURLToPath(
  new URL("../cssdoc.atrules.injection.tmLanguage.json", import.meta.url),
);
writeFileSync(atRuleOut, `${JSON.stringify(buildAtRuleInjectionGrammar(), null, 2)}\n`);
console.log(`Wrote ${atRuleOut}`);
