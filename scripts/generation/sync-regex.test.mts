import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

import { expect, test } from "vite-plus/test";

import { CSSDOC_PART_NAME, PATTERN_DEFINITIONS } from "../../packages/regex/src/index.ts";
import {
  formatCaptureMap,
  generateCaptureNames,
  syncRegex as syncFormattedRegex,
} from "./sync-regex.mts";

const DUPLICATE_BRANCHES = [/(?<same>a)/, /(?<same>b)/];

function syncRegex(
  check: boolean,
  target: string,
  definitions?: Parameters<typeof syncFormattedRegex>[2],
): void {
  syncFormattedRegex(check, target, definitions, undefined, (source) => source);
}

test("generation sorts entries and deduplicates nested and optional capture names", () => {
  const definitions = {
    ...PATTERN_DEFINITIONS,
    Z_EXAMPLE: { regex: /(?<outer>(?<optional>a)?)(?<last>b)/ },
    A_EXAMPLE: { regex: new RegExp(DUPLICATE_BRANCHES.map((pattern) => pattern.source).join("|")) },
    UNNAMED: { regex: /a/ },
    PRIMITIVE: {},
  };
  const source = generateCaptureNames(definitions);

  expect(source).toContain('"Z_EXAMPLE": "last" | "optional" | "outer";');
  expect(source).toContain('"A_EXAMPLE": "same";');
  expect(source.indexOf('"A_EXAMPLE":')).toBeLessThan(source.indexOf('"Z_EXAMPLE":'));
  expect(source).not.toContain('"UNNAMED":');
  expect(source).not.toContain('"PRIMITIVE":');
  expect(generateCaptureNames(definitions)).toBe(source);
});

test("renaming only a linked capture changes its generated type without identifier drift", () => {
  const regex = new RegExp(CSSDOC_PART_NAME.source.replace("(?<name>", "(?<renamed>"));
  const source = generateCaptureNames({ ...PATTERN_DEFINITIONS, CSSDOC_PART_NAME: { regex } });

  expect(source).toContain('"CSSDOC_PART_NAME": "renamed";');
  expect(source).not.toContain('"CSSDOC_PART_NAME": "name";');
});

test("linked property suffixes follow a changed canonical identifier shape", () => {
  const identifier = PATTERN_DEFINITIONS.CSS_IDENTIFIER.regex;
  if (!identifier) throw new Error("Missing canonical identifier");
  const fragment = identifier.source.slice("(?<identifier>".length, -1);
  const definitions = Object.fromEntries(
    Object.entries(PATTERN_DEFINITIONS).map(([name, definition]) => {
      const { regex } = definition;
      return [
        name,
        {
          ...definition,
          regex: regex
            ? new RegExp(regex.source.replaceAll(fragment, "[a-z]"), regex.flags)
            : undefined,
        },
      ];
    }),
  );

  expect(generateCaptureNames(definitions)).toContain('"CSS_PROPERTY_NAME":');

  const property = PATTERN_DEFINITIONS.CSS_PROPERTY_NAME.regex;
  if (!property) throw new Error("Missing property identifier");
  const mismatched = new RegExp(property.source.replace(fragment, "[a-z]"), property.flags);
  const empty = new RegExp(property.source.replace(fragment, ""), property.flags);

  expect(() =>
    generateCaptureNames({ ...PATTERN_DEFINITIONS, CSS_PROPERTY_NAME: { regex: mismatched } }),
  ).toThrow("CSS_PROPERTY_NAME: identifier fragment differs");
  expect(() =>
    generateCaptureNames({ ...PATTERN_DEFINITIONS, CSS_PROPERTY_NAME: { regex: empty } }),
  ).toThrow("CSS_PROPERTY_NAME: expected an optional custom-property capture");
});

test("identifier drift fails regeneration before overwriting or creating the output", () => {
  const directory = mkdtempSync(join(tmpdir(), "cssdoc-regex-sync-"));
  const target = join(directory, "capture-names.ts");
  const regex = new RegExp(CSSDOC_PART_NAME.source.replace("*", "+"));
  const definitions = { ...PATTERN_DEFINITIONS, CSSDOC_PART_NAME: { regex } };
  try {
    expect(() => syncRegex(false, target, definitions)).toThrow(
      /CSSDOC_PART_NAME: identifier fragment differs[\s\S]*Expected:[\s\S]*Actual:/,
    );
    expect(existsSync(target)).toBe(false);

    writeFileSync(target, "sentinel");

    expect(() => syncRegex(false, target, definitions)).toThrow("CSSDOC_PART_NAME");
    expect(readFileSync(target, "utf8")).toBe("sentinel");
    expect(() => syncRegex(true, target, definitions)).toThrow("CSSDOC_PART_NAME");
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test.each(["i", "m", "s", "u", "v"])(
  "matching flag %s drift identifies the affected pattern",
  (flag) => {
    const regex = new RegExp(CSSDOC_PART_NAME, flag);

    expect(() =>
      generateCaptureNames({ ...PATTERN_DEFINITIONS, CSSDOC_PART_NAME: { regex } }),
    ).toThrow(
      `CSSDOC_PART_NAME: identifier flags differ from CSS_IDENTIFIER\nExpected: ""\nActual: "${flag}"`,
    );
  },
);

test("inline modifiers and invalid positional capture paths fail explicitly", () => {
  const inline = new RegExp(`(?i:${CSSDOC_PART_NAME.source})`);

  expect(() =>
    generateCaptureNames({ ...PATTERN_DEFINITIONS, CSSDOC_PART_NAME: { regex: inline } }),
  ).toThrow("CSSDOC_PART_NAME: inline flag modifiers");
  expect(() =>
    generateCaptureNames({ ...PATTERN_DEFINITIONS, CSSDOC_PART_NAME: { regex: /a/ } }),
  ).toThrow("CSSDOC_PART_NAME: expected a single outer capture");

  const dimension = new RegExp(PATTERN_DEFINITIONS.CSS_DIMENSION.source.replace("(?<unit>", "(?:"));

  expect(() =>
    generateCaptureNames({ ...PATTERN_DEFINITIONS, CSS_DIMENSION: { regex: dimension } }),
  ).toThrow("CSS_DIMENSION: expected a dimension boundary, numeric capture, and unit capture");

  const property = new RegExp(
    PATTERN_DEFINITIONS.CSS_PROPERTY_NAME.source.replace("(?<custom>", "(?:"),
  );

  expect(() =>
    generateCaptureNames({ ...PATTERN_DEFINITIONS, CSS_PROPERTY_NAME: { regex: property } }),
  ).toThrow("CSS_PROPERTY_NAME: expected an optional custom-property capture");

  const nested = new RegExp(
    PATTERN_DEFINITIONS.CSSDOC_COMPONENT_REF.source.replace("(?<identifier>", "(?:"),
  );

  expect(() =>
    generateCaptureNames({ ...PATTERN_DEFINITIONS, CSSDOC_COMPONENT_REF: { regex: nested } }),
  ).toThrow("CSSDOC_COMPONENT_REF: expected the first nested capture");
  expect(() => generateCaptureNames({ ...PATTERN_DEFINITIONS, CSSDOC_PART_NAME: {} })).toThrow(
    "CSSDOC_PART_NAME: missing native regex",
  );
});

test("slot spelling and cursor flags stay outside the shared identifier contract", () => {
  expect(
    generateCaptureNames({
      ...PATTERN_DEFINITIONS,
      CSSDOC_SLOT_NAME: { regex: /(?<slot>x)/i },
      CSSDOC_PART_NAME: { regex: new RegExp(CSSDOC_PART_NAME, "dgy") },
    }),
  ).toContain('"CSSDOC_SLOT_NAME": "slot";');
});

test.each(["CSSDOC_MODIFIER_NAME", "CSS_DIMENSION", "CSS_PROPERTY_NAME", "CSSDOC_CSSPROP_NAME"])(
  "%s shares identifier spelling and matching flags, but capture renames are independent",
  (name) => {
    const original = PATTERN_DEFINITIONS[name].regex;
    if (!original) throw new Error(`Missing regex ${name}`);
    const renamed = new RegExp(
      original.source.replace(name === "CSS_DIMENSION" ? "(?<unit>" : "(?<name>", "(?<renamed>"),
      original.flags,
    );

    expect(generateCaptureNames({ ...PATTERN_DEFINITIONS, [name]: { regex: renamed } })).toContain(
      '"renamed',
    );

    const drift = new RegExp(original.source.replace("*", "+"), original.flags);

    expect(() =>
      generateCaptureNames({ ...PATTERN_DEFINITIONS, [name]: { regex: drift } }),
    ).toThrow(`${name}: identifier fragment differs`);
    expect(() =>
      generateCaptureNames({
        ...PATTERN_DEFINITIONS,
        [name]: { regex: new RegExp(original, "i") },
      }),
    ).toThrow(`${name}: identifier flags differ`);
  },
);

test("CLI formatting matches the checked-in capture map", () => {
  const target = resolve("packages/regex/src/generated/capture-names.ts");

  expect(formatCaptureMap(generateCaptureNames(), target)).toBe(readFileSync(target, "utf8"));
});

test("read-only checks reject missing and stale maps; repeated regeneration is byte-identical", () => {
  const directory = mkdtempSync(join(tmpdir(), "cssdoc-regex-sync-"));
  const target = join(directory, "capture-names.ts");
  try {
    expect(() => syncRegex(true, target)).toThrow("missing or stale");
    expect(existsSync(target)).toBe(false);

    syncRegex(false, target);
    const first = readFileSync(target, "utf8");
    syncRegex(false, target);

    expect(readFileSync(target, "utf8")).toBe(first);

    syncRegex(true, target);
    writeFileSync(target, `${first}// stale\n`);

    expect(() => syncRegex(true, target)).toThrow("missing or stale");
    expect(readFileSync(target, "utf8")).toBe(`${first}// stale\n`);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("Oxlint's actual regex plugin still inspects asserted native literals", () => {
  const directory = mkdtempSync(resolve("packages/regex/tests/.capture-lint-"));
  const target = join(directory, "asserted.ts");
  try {
    writeFileSync(
      target,
      `import type { NamedRegExp } from "../../src/types.ts";
const MATCH = /(?<name>a|a)/ as NamedRegExp<"name">;
void MATCH.exec("a")?.groups.name;
`,
    );
    const result = spawnSync("vp", ["lint", target, "--format", "json"], { encoding: "utf8" });
    if (result.error) throw result.error;

    expect(result.stderr).toBe("");
    expect(result.stdout).toContain("regexp(no-dupe-disjunctions)");
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});
