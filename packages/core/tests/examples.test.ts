import { expect, test } from "vite-plus/test";

import {
  projectPublicEntry,
  projectPublicExamples,
  selectExampleIndices,
  selectExamples,
} from "../src/examples.ts";
import type { CssDocEntry } from "../src/model.ts";
import { parseCssDocs } from "../src/parse.ts";

test("selects labeled and unlabeled examples while always excluding private examples", () => {
  const examples = ["unlabeled", "docs", "demo", "private"];
  const publicEntry = { examples };
  expect(selectExamples(publicEntry)).toBe(examples);

  const entry = {
    examples,
    exampleLabels: { 1: ["docs"], 2: ["demo"], 3: ["docs"] },
    privateExamples: [3],
  };
  expect(selectExamples(entry)).toEqual(["unlabeled", "docs", "demo"]);
  expect(selectExamples(entry, { labels: ["docs"] })).toEqual(["unlabeled", "docs"]);
  expect(selectExamples(entry, { labels: ["demo"], includeUnlabeled: false })).toEqual(["demo"]);
  expect(selectExampleIndices(entry, { labels: [], includeUnlabeled: false })).toEqual([]);
});

test("projects private examples and prose without mutating their original indexes", () => {
  const base = parseCssDocs("/** @component button */\n.button {}")[0];
  const prose = (text: string, exampleIndex?: number, isPrivate = false) => ({
    tag: "example",
    header: "",
    text,
    mode: "plain" as const,
    span: { start: 0, end: text.length },
    ...(exampleIndex === undefined ? {} : { exampleIndex }),
    ...(isPrivate ? { private: true } : {}),
  });
  const entry: CssDocEntry = {
    ...base,
    examples: ["secret", "public", "unlabeled"],
    privateExamples: [0],
    exampleLabels: { 0: ["private"], 1: ["docs"] },
    prose: [prose("secret", 0), prose("public", 1), prose("general"), prose("hidden", 2, true)],
  };
  const projected = projectPublicExamples(entry);
  expect(projected.examples).toEqual(["public", "unlabeled"]);
  expect(projected.exampleLabels).toEqual({ 0: ["docs"] });
  expect(projected.privateExamples).toBeUndefined();
  expect(projected.prose?.map(({ text, exampleIndex }) => ({ text, exampleIndex }))).toEqual([
    { text: "public", exampleIndex: 0 },
    { text: "general", exampleIndex: undefined },
  ]);
  expect(entry.examples).toEqual(["secret", "public", "unlabeled"]);
  expect(entry.exampleLabels).toEqual({ 0: ["private"], 1: ["docs"] });
  expect(projectPublicExamples(base)).toBe(base);
});

test("removes private remarks, usage, and todos while retaining public fields", () => {
  const base = parseCssDocs("/** @component button */\n.button {}")[0];
  const entry: CssDocEntry = {
    ...base,
    remarks: "hidden remarks",
    usage: "hidden usage",
    privateRemarks: "internal",
    todos: ["finish"],
    prose: [
      {
        tag: "remarks",
        header: "",
        text: "hidden remarks",
        mode: "plain",
        private: true,
        field: "remarks",
        span: { start: 0, end: 14 },
      },
      {
        tag: "usage",
        header: "",
        text: "hidden usage",
        mode: "plain",
        private: true,
        field: "usage",
        span: { start: 0, end: 12 },
      },
    ],
  };
  const projected = projectPublicEntry(entry);
  expect(projected.remarks).toBeUndefined();
  expect(projected.usage).toBeUndefined();
  expect(projected.privateRemarks).toBeUndefined();
  expect(projected.todos).toEqual([]);
  expect(projected.prose).toBeUndefined();
  expect(entry.privateRemarks).toBe("internal");
  expect(projectPublicEntry(base)).toBe(base);
});

test("removes a private record-header summary from public projection", () => {
  const entry = parseCssDocs("/** @component card {@private} - Secret.\n */\n.card {}")[0];
  expect(entry.summary).toBe("Secret.");
  expect(entry.visibility).toBe("internal");
  expect(projectPublicEntry(entry).summary).toBeUndefined();
  expect(entry.summary).toBe("Secret.");
});
