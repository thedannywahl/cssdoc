import type { DIRECTIVES } from "../definitions/directives.ts";
import type { RuleFixtures } from "../types.ts";

/** Pass and fail examples for directives rules. */
export const DIRECTIVE_FIXTURES: Partial<Record<keyof typeof DIRECTIVES, RuleFixtures>> = {
  "cssdoc-directive": {
    passes: [
      {
        css: "/* cssdoc-expect-error missing-summary */\n/**\n * @component chip\n */\n.chip { color: red; }",
        config: { rules: { "missing-summary": "warn" } },
        note: "The expectation matches the missing summary on the next line.",
      },
    ],
    fails: [
      {
        css: "/* cssdoc-expect-error */\n.plain { color: red; }",
        reason: "Nothing on the next line reports a problem, so the expectation is unused.",
        expect: { count: 1 },
      },
      {
        css: "/* cssdoc-disable-next-line typo */\n.card {}",
        reason: "`typo` isn't a cssdoc rule.",
      },
      {
        css: "/* cssdoc-disable missing-summary -- generated */\n.card {}",
        reason: 'Directive reasons use " - " as the separator, not "--".',
      },
    ],
  },
};
