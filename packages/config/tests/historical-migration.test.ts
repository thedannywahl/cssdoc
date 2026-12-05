import { readFileSync } from "node:fs";

import { createIndex } from "@cssdoc/index";
import * as index018 from "@cssdoc/index-018";
import * as index020 from "@cssdoc/index-020";
import { renderEntry } from "@cssdoc/markdown";
import { renderEntry as render018 } from "@cssdoc/markdown-018";
import { renderEntry as render020 } from "@cssdoc/markdown-020";
import { lintModel } from "@cssdoc/providers";
import * as providers018 from "@cssdoc/providers-018";
import * as providers020 from "@cssdoc/providers-020";
import { expect, test } from "vite-plus/test";

test.each([
  ["tabs.css", "tabs-bem", "tabs.css", "bem"],
  ["tabs.bare.css", "tabs-bare", "tabs.css", "bare"],
  ["tabs.rscss.css", "tabs-rscss", "tabs.css", "rscss"],
  ["x-banner.css", "x-banner", "banner.css", "bare"],
] as const)(
  "compares historical and reviewed model, diagnostics, and Markdown for %s",
  (file, scenario, liveFile, modifierConvention) => {
    const liveCss = readFileSync(
      new URL(`../../../examples/${scenario}/${liveFile}`, import.meta.url),
      "utf8",
    );
    const current = createIndex(liveCss, { modifierConvention });
    const currentEntry = current.entries[0];
    if (!currentEntry?.summary) throw new Error("Missing current entry or summary");
    const currentMarkdown = renderEntry(currentEntry);
    for (const [version, fixture, parse] of [
      ["0.18", "../../../fixtures/migration/0.18/", historical018],
      ["0.20", "../../../fixtures/migration/0.20/", historical020],
    ] as const) {
      const oldCss = readFileSync(new URL(`${fixture}${file}`, import.meta.url), "utf8");
      const old = parse(oldCss, modifierConvention);

      expect(old.entry.name).toBe(currentEntry.name);
      expect(old.entry.className).toBe(currentEntry.className);
      expect(old.entry.summary).toBe(currentEntry.summary);
      expect(old.entry.parts.map(({ name }) => name).toSorted()).toEqual(
        currentEntry.parts.map(({ name }) => name).toSorted(),
      );
      expect(
        old.entry.parts.map(({ name, description }) => ({
          name,
          description:
            name === "tab"
              ? "A single tab control. `:state(selected)` shows its panel; `:state(disabled)` prevents interaction."
              : description,
        })),
      ).toEqual(currentEntry.parts.map(({ name, description }) => ({ name, description })));
      expect(old.entry.modifiers.map(({ name }) => name).toSorted()).toEqual(
        currentEntry.modifiers.map(({ name }) => name).toSorted(),
      );
      expect(old.entry.examples).toEqual(currentEntry.examples.map(({ text }) => text));

      for (const markdown of [old.markdown, currentMarkdown]) {
        expect(markdown).toContain(currentEntry.summary);
      }

      expect({
        historical: { diagnostics: old.diagnostics, markdown: old.markdown },
        current: {
          diagnostics: lintModel(current).map(({ rule, message }) => ({ rule, message })),
          markdown: currentMarkdown,
        },
      }).toMatchSnapshot(version);
    }
  },
);

function historical018(css: string, modifierConvention: "bem" | "bare" | "rscss") {
  const index = index018.createIndex(css, { modifierConvention });
  const entry = index.entries.at(0);
  if (!entry) throw new Error("Missing historical 0.18 entry");
  return {
    entry,
    markdown: render018(entry),
    diagnostics: providers018.lintModel(index).map(({ rule, message }) => ({ rule, message })),
  };
}

function historical020(css: string, modifierConvention: "bem" | "bare" | "rscss") {
  const index = index020.createIndex(css, { modifierConvention });
  const entry = index.entries.at(0);
  if (!entry) throw new Error("Missing historical 0.20 entry");
  return {
    entry,
    markdown: render020(entry),
    diagnostics: providers020.lintModel(index).map(({ rule, message }) => ({ rule, message })),
  };
}
