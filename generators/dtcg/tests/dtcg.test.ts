import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { createIndex, indexFromEntries } from "@cssdoc/index";
import { expect, test } from "vite-plus/test";

import { toDtcg, writeDtcg } from "../src/index.ts";

const CSS = `
/**
 * @component button - The primary action control.
 * @property --button-radius — The corner radius.
 */
.button { color: red; }
@property --button-radius { syntax: "<length>"; inherits: false; initial-value: 4px; }
@property --button-count { syntax: "<integer>"; inherits: false; initial-value: 0; }
`;

test("toDtcg maps custom properties to DTCG tokens grouped by record", () => {
  const tokens = toDtcg(createIndex(CSS));

  expect(tokens.button["button-radius"]).toEqual({
    $value: "4px",
    $type: "dimension",
    $description: "The corner radius.",
  });
  expect(tokens.button["button-count"]).toEqual({
    $value: "0",
    $type: "number",
  });
});

test("doesn't present dynamic class-part families as design tokens", () => {
  const css = "/** @component card */ .card {} .card__item-aaaa {}";
  const start = css.indexOf("aaaa");
  const index = createIndex(css, {
    interpolations: [{ start, end: start + 4, kind: "dynamic" }],
  });

  expect(index.entries[0].parts[0]).toMatchObject({ name: "card__item-*", pattern: true });
  expect(toDtcg(index)).toEqual({});
});

test("omits empty records and handles missing, unknown, and whitespace-padded syntax", () => {
  const entry = createIndex(CSS).entries[0];
  const index = indexFromEntries([
    {
      ...entry,
      cssPropertiesDeclared: [
        { name: "--missing" },
        { name: "plain", syntax: "<unknown>", description: "Custom value" },
        { name: "--color", syntax: " <color> ", initialValue: "red" },
      ],
    },
    { ...entry, name: "empty", cssPropertiesDeclared: [] },
  ]);

  expect(toDtcg(index)).toEqual({
    button: {
      missing: { $value: "" },
      plain: { $value: "", $description: "Custom value" },
      color: { $value: "red", $type: "color" },
    },
  });
});

test("omits internal records and projects private links from property descriptions", () => {
  const entry = createIndex(CSS).entries[0];
  const index = indexFromEntries([
    {
      ...entry,
      cssPropertiesDeclared: [{ name: "--color", description: "See {@link secret | details}." }],
    },
    { ...entry, name: "secret", className: ".secret", visibility: "internal" },
  ]);
  const output = JSON.stringify(toDtcg(index));

  expect(output).not.toContain("secret");
  expect(output).toContain("See details.");
});

test("renders public inline links as text in token descriptions", () => {
  const index = createIndex(`/**
 * @component button
 * @property --color - See {@link card | cards} and {@link url("https://example.com") | the guide}.
 */
.button { --color: red; }
/** @component card */ .card {}`);

  expect(toDtcg(index).button.color.$description).toBe("See cards and the guide.");
});

test("renders links in model-only descriptions without altering code spans", () => {
  const entry = createIndex(CSS).entries[0];
  const index = indexFromEntries([
    {
      ...entry,
      cssPropertiesDeclared: [
        { name: "--color", description: "See {@link button | buttons} and `{@link button}`." },
      ],
    },
  ]);

  expect(toDtcg(index).button.color.$description).toBe("See buttons and `{@link button}`.");
});

test("rejects record names containing a DTCG group path separator", () => {
  const entry = createIndex(CSS).entries[0];

  expect(() => toDtcg(indexFromEntries([{ ...entry, name: "forms.button" }]))).toThrow(
    'Invalid DTCG group name "forms.button"',
  );
});

test("rejects duplicate record groups rather than overwriting tokens", () => {
  const entry = createIndex(CSS).entries[0];
  const index = indexFromEntries([entry, { ...entry }]);

  expect(() => toDtcg(index)).toThrow('duplicate record name "button"');
});

test("writes tokens to a nested output path", () => {
  const directory = mkdtempSync(join(tmpdir(), "cssdoc-dtcg-"));
  try {
    const index = createIndex(CSS);
    const outFile = join(directory, "nested", "tokens.json");

    expect(writeDtcg({ index, outFile })).toEqual({ outFile });
    expect(JSON.parse(readFileSync(outFile, "utf8"))).toEqual(toDtcg(index));
    expect(readFileSync(outFile, "utf8").endsWith("\n")).toBe(true);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});
