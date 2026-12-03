import grammarkdownGrammar from "@cssdoc/grammarkdown-tmlanguage";
import type { NamedRegExp } from "@cssdoc/regex";
import cssdocGrammar, { cssdocAtRules } from "@cssdoc/tmlanguage";
import type { UserConfig } from "vitepress";

import type { CaptureNames as LocalCaptureNames } from "../generated/regex-capture-names.ts";
import { mermaidPlugin } from "../plugins/vitepress-mermaid/index.js";

/* oxlint-disable typescript/no-unsafe-type-assertion -- Capture contracts are generated from native sources. */
/** Captures a grammar production name from a rendered grammar line. */
const GRAMMAR_PRODUCTION = /^(?<name>[A-Z][A-Z0-9]*)\s+:{1,3}(?=\s|$)/i as NamedRegExp<
  LocalCaptureNames["config/markdown.GRAMMAR_PRODUCTION"]
>;
/** Captures the severity and target from a diagnostic code-fence attribute. */
const EXAMPLE_DIAGNOSTIC =
  /(?:^|\s)diagnostic-(?<level>warning|error)="(?<target>[^"]+)"/ as NamedRegExp<
    LocalCaptureNames["config/markdown.EXAMPLE_DIAGNOSTIC"]
  >;
/* oxlint-enable typescript/no-unsafe-type-assertion */

/** Languages, highlighting, and diagram support shared by all versions. */
export const markdown: UserConfig["markdown"] = {
  languages: [grammarkdownGrammar, cssdocGrammar, cssdocAtRules],
  codeTransformers: [
    {
      preprocess(code, options) {
        /* oxlint-disable eslint/no-underscore-dangle -- Shiki exposes this metadata key. */
        const diagnostic = EXAMPLE_DIAGNOSTIC.exec(options.meta?.__raw ?? "");
        /* oxlint-enable eslint/no-underscore-dangle */
        if (!diagnostic) return;
        const [, level, target] = diagnostic;
        const start = code.indexOf(target);
        if (start === -1) throw new Error(`Diagnostic target missing from code example: ${target}`);
        (options.decorations ??= []).push({
          start,
          end: start + target.length,
          properties: { class: `cssdoc-example-${level}` },
        });
      },
    },
    {
      line(node, line) {
        if (this.options.lang !== "grammarkdown") return;
        const text = this.tokens[line - 1]?.map(({ content }) => content).join("") ?? "";
        const production = GRAMMAR_PRODUCTION.exec(text);
        if (production) node.properties.id = `production-${production[1].toLowerCase()}`;
      },
    },
  ],
  config: (md) => {
    md.use(mermaidPlugin);
  },
};
