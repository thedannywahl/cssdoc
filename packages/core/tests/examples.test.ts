import { expect, test } from "vite-plus/test";

import {
  projectPublicEntry,
  projectPublicExamples,
  selectExampleIndices,
  selectExamples,
} from "../src/examples.ts";
import { toJson } from "../src/lite.ts";
import type { CssDocEntry } from "../src/model.ts";
import { parseCssDocs } from "../src/parse.ts";

test("lite JSON publishes selector contexts only for uniquely visible local targets", () => {
  const [target, owner] = parseCssDocs(
    `/** @component button */ .button {}
/** @component card */ .card {}`,
    { fileName: "components.css" },
  );
  owner.selectorContexts = [
    {
      target: { name: "button", kind: "component", sourceKey: "components.css" },
      start: 5,
      end: 14,
    },
  ];

  expect(toJson([target, owner])).toContain('"selectorContexts"');
  expect(toJson([owner])).not.toContain('"selectorContexts"');
  expect(toJson([{ ...target, visibility: "internal" }, owner])).not.toContain(
    '"selectorContexts"',
  );
  expect(toJson([target, { ...target }, owner])).not.toContain('"selectorContexts"');
  expect(toJson([owner], { includePrivate: true })).toContain('"selectorContexts"');

  owner.selectorContexts[0].target.providerId = "";

  expect(toJson([target, owner])).not.toContain('"selectorContexts"');
});

test("selects labeled and unlabeled examples while always excluding private examples", () => {
  const entry = {
    examples: [
      { text: "unlabeled" },
      { text: "docs", labels: ["docs"] },
      { text: "demo", labels: ["demo"] },
      { text: "private", labels: ["docs"], private: true },
    ],
  };

  expect(selectExamples(entry)).toEqual(["unlabeled", "docs", "demo"]);
  expect(selectExamples(entry, { labels: ["docs"] })).toEqual(["unlabeled", "docs"]);
  expect(selectExamples(entry, { labels: ["demo"], includeUnlabeled: false })).toEqual(["demo"]);
  expect(selectExampleIndices(entry, { labels: [], includeUnlabeled: false })).toEqual([]);
  expect(selectExampleIndices(entry, { labels: ["docs"], includeUnlabeled: false }, true)).toEqual([
    1, 3,
  ]);
});

test("projects private examples and prose without mutating their metadata", () => {
  const base = parseCssDocs("/** @component button */\n.button {}")[0];
  const prose = (text: string, isPrivate = false) => ({
    tag: "example",
    header: "",
    text,
    mode: "plain" as const,
    span: { start: 0, end: text.length },
    ...(isPrivate ? { private: true } : {}),
  });
  const entry: CssDocEntry = {
    ...base,
    examples: [
      { text: "secret", labels: ["private"], private: true, prose: prose("secret") },
      { text: "public", labels: ["docs"], prose: prose("public") },
      { text: "unlabeled" },
      { text: "hidden", prose: prose("hidden", true) },
    ],
    prose: [prose("general"), prose("hidden", true)],
  };
  const projected = projectPublicExamples(entry);

  expect(projected.examples.map(({ text, labels }) => ({ text, labels }))).toEqual([
    { text: "public", labels: ["docs"] },
    { text: "unlabeled", labels: undefined },
  ]);
  expect(projected.prose?.map(({ text }) => text)).toEqual(["general"]);
  expect(entry.examples[0]).toMatchObject({ text: "secret", labels: ["private"], private: true });
  expect(projectPublicExamples(base)).toBe(base);
});

test("removes private remarks and todos while retaining public fields", () => {
  const base = parseCssDocs("/** @component button */\n.button {}")[0];
  const entry: CssDocEntry = {
    ...base,
    remarks: "hidden remarks",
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
        tag: "remarks",
        remarkKind: "usage",
        header: "",
        text: "hidden usage",
        mode: "plain",
        private: true,
        span: { start: 0, end: 12 },
      },
    ],
  };
  const projected = projectPublicEntry(entry);

  expect(projected.remarks).toBeUndefined();
  expect(projected.todos).toEqual([]);
  expect(projected.prose).toBeUndefined();
  expect(entry.prose).toHaveLength(2);
  expect(projectPublicEntry(base)).toBe(base);
});

test("never publishes undivided private remarks alongside public remarks", () => {
  const [entry] = parseCssDocs(`/** @component card
 * @remarks todo Fix later.
 * @remarks {@private } Secret.
 * @remarks - Public.
 * @remarks - More.
 */ .card {}`);
  const projected = projectPublicEntry(entry);

  expect(projected.remarks).toBe("Public.\n\nMore.");
  expect(JSON.stringify(projected)).not.toContain("Fix later.");
  expect(JSON.stringify(projected)).not.toContain("Secret.");
});

test("removes a private record-header summary from public projection", () => {
  const entry = parseCssDocs("/** @component card {@private} - Secret.\n */\n.card {}")[0];

  expect(entry.summary).toBe("Secret.");
  expect(entry.visibility).toBe("internal");
  expect(projectPublicEntry(entry).summary).toBeUndefined();
  expect(entry.summary).toBe("Secret.");
});

test("keeps private annotation references unlinked without exposing their prose", () => {
  const [entry] = parseCssDocs(`/** @component card
 * @ref 3 {@private} - Private reference.
 */ .card {}`);

  const projected = projectPublicEntry(entry);

  expect(projected.refs).toEqual([{ ref: 3, attachment: "record" }]);
  expect(JSON.stringify(projected)).not.toContain("Private reference.");
});
