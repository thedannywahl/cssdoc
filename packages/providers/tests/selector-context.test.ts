import { CssDocIndex, createIndex } from "@cssdoc/index";
import { expect, test } from "vite-plus/test";

import {
  checkUndocumentedSelectorReferences,
  definitionForSelectorContext,
  hoverForSelectorContext,
  resolveRuleSeverities,
  selectorContextTarget,
} from "../src/index.ts";

test("undocumented selector evidence respects disabled rules and rejects invalid ranges", () => {
  const source = "${Button}:hover";
  const invalid = [{ name: "Button", start: -1, end: 9 }];
  const disabled = resolveRuleSeverities({ "undocumented-template-selector": "off" });
  const enabled = resolveRuleSeverities({ "undocumented-template-selector": "warn" });

  expect(checkUndocumentedSelectorReferences(source, invalid, disabled)).toEqual([]);
  expect(() => checkUndocumentedSelectorReferences(source, invalid, enabled)).toThrow(
    "Undocumented selector references must have valid source ranges.",
  );
});

test("selector references require a unique source-qualified record and an in-range offset", () => {
  const parsed = createIndex("/** @component card */ .card {}", { file: "card.ts" });
  const original = createIndex("/** @component button - Primary. */ .button {}", {
    file: "button.ts",
  });
  const origin = new CssDocIndex(
    parsed.records.map((record) => ({
      ...record,
      entry: {
        ...record.entry,
        selectorContexts: [
          {
            target: { name: "button", kind: "component", sourceKey: "button.ts" },
            start: 5,
            end: 9,
          },
        ],
      },
    })),
    "card.ts",
  );
  const sources = [origin, original];
  const target = selectorContextTarget(origin, 5, sources);

  expect(target?.record.entry.name).toBe("button");
  expect(target && definitionForSelectorContext(target)?.file).toBe("button.ts");
  expect(selectorContextTarget(origin, 9, sources)).toBeUndefined();
  expect(selectorContextTarget(origin, 5, [origin, original, original])).toBeUndefined();
  expect(selectorContextTarget(origin, 5, [origin])).toBeUndefined();
  expect(
    definitionForSelectorContext({
      index: original,
      record: { ...original.records[0], span: undefined },
    }),
  ).toBeUndefined();

  const providerOrigin = new CssDocIndex(
    origin.records.map((record) => ({
      ...record,
      entry: {
        ...record.entry,
        selectorContexts: [
          {
            target: {
              name: "button",
              kind: "component",
              sourceKey: "button.ts",
              providerId: "external",
            },
            start: 5,
            end: 9,
          },
        ],
      },
    })),
    "card.ts",
  );

  expect(selectorContextTarget(providerOrigin, 5, [providerOrigin, original])).toBeUndefined();
});

test("host bindings label generated-root hovers instead of invented selectors", () => {
  const parsed = createIndex("/** @component button - Primary. */ .button {}", {
    file: "button.ts",
  });
  const record = parsed.records[0];
  const target = {
    index: parsed,
    record: {
      ...record,
      ruleSpan: undefined,
      entry: {
        ...record.entry,
        source: {
          ...record.entry.source,
          binding: { name: "Button", kind: "component" as const, exportedNames: [] },
        },
      },
    },
  };
  const hover = hoverForSelectorContext(
    target,
    "compact",
    undefined,
    undefined,
    undefined,
    "markdown",
    {
      baseHref: "/",
      extension: ".md",
      view: "author",
    },
  );

  expect(hover?.contents).toContain("Button");
  expect(hover?.contents).toContain("Primary.");
  expect(hover?.contents).not.toContain(".button");
});
