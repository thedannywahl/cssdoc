import { createIndex } from "@cssdoc/index";
/**
 * Tests for @eslint/css 2.0:
 * - Preset configurations (recommended, classUsage, full)
 * - New cssdoc-specific rules (require-component-docs, valid-custom-properties)
 * - Configuration structure and plugin interface
 */
import css from "@eslint/css";
import { Linter } from "eslint";
import { expect, test, vi } from "vite-plus/test";

import { CssDocLanguageService } from "../../../servers/language-server/src/service.ts";
import packageMetadata from "../package.json" with { type: "json" };
import plugin from "../src/index.ts";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function record(value: unknown): Record<string, unknown> {
  if (!isRecord(value)) {
    throw new TypeError("Expected a configuration object");
  }
  return value;
}

// ── Preset Configuration Tests ──────────────────────────────────────────────────────────────────

test("plugin.configs.recommended is an array", () => {
  expect(Array.isArray(plugin.configs.recommended)).toBe(true);
});

test("plugin.configs.classUsage is a function", () => {
  expect(plugin.configs.classUsage).toBeTypeOf("function");
});

test("plugin.configs.classUsage() returns an array", () => {
  const result = plugin.configs.classUsage();

  expect(Array.isArray(result)).toBe(true);
});

test("plugin.configs.full is a function", () => {
  expect(plugin.configs.full).toBeTypeOf("function");
});

test("plugin.configs.full() returns an array", () => {
  const result = plugin.configs.full();

  expect(Array.isArray(result)).toBe(true);
});

test("plugin.configs.recommended includes cssdoc plugin", () => {
  const config = record(plugin.configs.recommended[0]);

  expect(config.files).toEqual(["**/*.css"]);
  expect(config.language).toBe("css/css");
});

test("plugin.configs.recommended maps cssdoc severities to ESLint severities", () => {
  const rules = record(plugin.configs.recommended[0].rules);

  expect(rules["cssdoc/doc-errors"]).toBe("error");
  expect(rules["cssdoc/doc-warnings"]).toBe("warn");
  expect(plugin.configs.strict).toBeUndefined();
  expect(plugin.configs.relaxed).toBeUndefined();
});

test("plugin.configs.classUsage() returns config for JS and HTML files", () => {
  const result = plugin.configs.classUsage();

  expect(result).toHaveLength(2);
  expect(result[0].files).toContain("**/*.{js,jsx,ts,tsx}");
  expect(result[1].files).toContain("**/*.html");
});

test("plugin.configs.classUsage() enables class usage checks", () => {
  const result = plugin.configs.classUsage();
  const rules = record(result[0].rules);

  expect(rules["cssdoc/valid-class-usage"]).toBe("warn");
});

test("plugin.configs.full() combines recommended and classUsage", () => {
  const result = plugin.configs.full();

  // Should have recommended config + classUsage configs (3 total: 1 from recommended + 2 from classUsage)
  expect(result).toHaveLength(3);
});

test("plugin.configs.full() without options returns recommended + classUsage", () => {
  const result = plugin.configs.full();

  expect(result).toHaveLength(3);
});

// ── require-component-docs ────────────────────────────────────────────────────────────

test("require-component-docs rule is registered in plugin", () => {
  expect(plugin.rules["require-component-docs"]).toBeDefined();
});

test("require-component-docs has proper meta structure", () => {
  const rule = plugin.rules["require-component-docs"];

  expect(rule.meta.type).toBe("suggestion");
  expect(rule.meta.docs.description).toBe(
    "Require @component documentation for component-like selectors.",
  );
  expect(rule.meta.schema).toBeDefined();
  expect(Array.isArray(rule.meta.schema)).toBe(true);
});

test("require-component-docs schema has proper structure", () => {
  const rule = plugin.rules["require-component-docs"];
  const schema = record(rule.meta.schema[0]);

  expect(schema.type).toBe("object");
  expect(schema.additionalProperties).toBe(false);
});

test("require-component-docs schema has pattern property", () => {
  const rule = plugin.rules["require-component-docs"];
  const properties = record(record(rule.meta.schema[0]).properties);

  expect(properties.pattern).toBeDefined();

  const patternProp = record(properties.pattern);

  expect(patternProp.type).toBe("string");
  expect(patternProp.description).toContain("RegExp pattern");
});

test("require-component-docs schema has skipUtilities property", () => {
  const rule = plugin.rules["require-component-docs"];
  const properties = record(record(rule.meta.schema[0]).properties);

  expect(properties.skipUtilities).toBeDefined();

  const skipUtilProp = record(properties.skipUtilities);

  expect(skipUtilProp.type).toBe("boolean");
  expect(skipUtilProp.description).toContain("@utility");
});

test("require-component-docs create function returns object with Rule visitor", () => {
  const rule = plugin.rules["require-component-docs"];
  const mockContext = {
    options: [],
    sourceCode: { text: "", getLocFromIndex: () => ({ line: 1, column: 0 }) },
    report: vi.fn<() => void>(),
  };
  const visitors = rule.create(mockContext);

  expect(visitors).toBeTypeOf("object");
  expect(visitors.Rule).toBeTypeOf("function");
});

test("require-component-docs matches configured component names before selector suffixes", () => {
  const messages: string[] = [];
  const visitors = plugin.rules["require-component-docs"].create({
    options: [{ pattern: "^Button$" }],
    sourceCode: { text: "", getLocFromIndex: () => ({ line: 1, column: 0 }) },
    report: ({ message }: { message: string }) => messages.push(message),
  });
  for (const selector of [".ButtonPrimary", ".Button:hover", ".Button-secondary", ".card"]) {
    const node = { type: "Rule", selector: { value: selector } };
    visitors.Rule(node);
  }

  expect(messages).toEqual(
    Array.from({ length: 3 }, () => "Component `.Button` should have a @component doc comment."),
  );
});

test("require-component-docs honors documentation and utility markers", () => {
  const report = vi.fn<(descriptor: { message: string }) => void>();
  const context = {
    options: [],
    sourceCode: { text: "", getLocFromIndex: () => ({ line: 1, column: 0 }) },
    report,
  };
  const visitor = plugin.rules["require-component-docs"].create(context).Rule;
  const body = { type: "Rule", selector: { value: "body" } };
  const documented = {
    type: "Rule",
    selector: { value: ".Card" },
    raws: { between: "/** documented */" },
  };
  const utility = {
    type: "Rule",
    selector: { value: ".Utility" },
    raws: { between: "/* @utility */" },
  };
  visitor(body);
  visitor(documented);
  visitor(utility);

  expect(report).not.toHaveBeenCalled();

  const strict = plugin.rules["require-component-docs"].create({
    ...context,
    options: [{ skipUtilities: false }],
  }).Rule;
  strict(utility);

  expect(report.mock.calls[0][0].message).toContain(".Utility");
});

// ── valid-custom-properties ───────────────────────────────────────────────────────────

test("valid-custom-properties rule is registered in plugin", () => {
  expect(plugin.rules["valid-custom-properties"]).toBeDefined();
});

test("valid-custom-properties has proper meta structure", () => {
  const rule = plugin.rules["valid-custom-properties"];

  expect(rule.meta.type).toBe("problem");
  expect(rule.meta.docs.description).toContain("custom property");
  expect(rule.meta.schema).toBeDefined();
  expect(Array.isArray(rule.meta.schema)).toBe(true);
});

test("valid-custom-properties schema is properly defined", () => {
  const rule = plugin.rules["valid-custom-properties"];
  const { schema } = rule.meta;

  // Schema is defined but empty since this rule doesn't take options
  expect(Array.isArray(schema)).toBe(true);
});

test("valid-custom-properties create function returns a stylesheet visitor", () => {
  const rule = plugin.rules["valid-custom-properties"];
  const mockContext = {
    options: [],
    sourceCode: { text: "", getLocFromIndex: () => ({ line: 1, column: 0 }) },
    report: vi.fn<() => void>(),
    filename: "test.css",
    cwd: process.cwd(),
  };
  const visitors = rule.create(mockContext);

  expect(visitors).toBeTypeOf("object");
  expect(visitors.StyleSheet).toBeTypeOf("function");
});

test("valid-custom-properties reads registrations and values from the CSS AST", () => {
  const source = `
    /* @property --ignored { syntax: "<number>"; } */
    .x { --color: invalid; --length: invalid; --count: invalid; --ignored: invalid; }
    @property --color { syntax: '<color>'; }
    @media screen {
      @property --length { syntax: "<length>"; }
    }
    @property --count { syntax: "<number>"; }
    .valid { --color: #fff; --length: 1.5rem; --count: 42; --length: var(--gap); width: var(--length, blue); }
  `;
  const messages = new Linter()
    .verify(
      source,
      [
        {
          files: ["**/*.css"],
          plugins: { css, cssdoc: plugin },
          language: "css/css",
          rules: { "cssdoc/valid-custom-properties": "error" },
        },
      ],
      "test.css",
    )
    .map(({ message }) => message);

  expect(messages).toEqual([
    "[invalid-property-value] `invalid` doesn't match the declared syntax `<color>` of `--color`.",
    "[invalid-property-value] `invalid` doesn't match the declared syntax `<length>` of `--length`.",
    "[invalid-property-value] `invalid` doesn't match the declared syntax `<number>` of `--count`.",
    "[invalid-fallback-value] `var(--length, …)` fallback `blue` doesn't match the declared syntax `<length>`.",
  ]);
});

test("valid-custom-properties skips CSS that the shared index can't parse", () => {
  const verify = (source: string) =>
    new Linter().verify(
      source,
      [
        {
          files: ["**/*.css"],
          plugins: { css, cssdoc: plugin },
          language: "css/css",
          rules: { "cssdoc/valid-custom-properties": "error" },
        },
      ],
      "test.css",
    );

  expect(verify(".a { color: red; }\n/* open")).toEqual([]);
});

test("valid-custom-properties agrees with language-server value diagnostics", () => {
  const source = `/** @declaration properties */
@property --color { syntax: "<color>"; inherits: false; initial-value: red; }
@property --length { syntax: "<length>"; inherits: false; initial-value: 1px; }
@property --count { syntax: "<number>"; inherits: false; initial-value: 1; }
.card { --color: invalid; --length: invalid; --count: invalid; width: var(--length, blue); }`;
  const messages = new Linter().verify(
    source,
    [
      {
        files: ["**/*.css"],
        plugins: { css, cssdoc: plugin },
        language: "css/css",
        rules: { "cssdoc/valid-custom-properties": "error" },
      },
    ],
    "test.css",
  );
  const service = new CssDocLanguageService(createIndex(source, { file: "test.css" }));
  const diagnostics = service
    .diagnostics(source, "css", "test.css")
    .filter((d) => d.code === "invalid-property-value" || d.code === "invalid-fallback-value");

  expect(messages.map((m) => m.message).sort()).toEqual(
    diagnostics.map((d) => `[${String(d.code)}] ${d.message}`).sort(),
  );
  expect(messages).toHaveLength(4);
});

// ── Verify Schemas Are Complete ─────────────────────────────────────────────────

test.each(["doc-errors", "doc-warnings"])("%s schema has proper structure", (name) => {
  const rule = plugin.rules[name];
  const schema = record(rule.meta.schema[0]);

  expect(schema.type).toBe("object");
  expect(schema.properties).toBeDefined();
  expect(schema.additionalProperties).toBe(false);
});

test.each(["doc-errors", "doc-warnings"])("%s schema has all expected properties", (name) => {
  const rule = plugin.rules[name];
  const properties = record(record(rule.meta.schema[0]).properties);

  expect(properties.rules).toBeDefined();
  expect(properties.modifierConvention).toBeUndefined();
  expect(properties.structureIgnore).toBeUndefined();
  expect(properties.naming).toBeDefined();
});

test("valid-class-usage takes no separate project options", () => {
  expect(plugin.rules["valid-class-usage"].meta.schema).toEqual([]);
});

// ── Plugin Rules Export ─────────────────────────────────────────────────────────────────────────

test("plugin.rules has all expected rules", () => {
  expect(plugin.rules["doc-errors"]).toBeDefined();
  expect(plugin.rules["doc-warnings"]).toBeDefined();
  expect(plugin.rules["valid-class-usage"]).toBeDefined();
  expect(plugin.rules["require-component-docs"]).toBeDefined();
  expect(plugin.rules["valid-custom-properties"]).toBeDefined();
});

test("plugin.rules exports have required meta structure", () => {
  for (const [_name, rule] of Object.entries(plugin.rules)) {
    expect(rule.meta).toBeDefined();
    expect(["problem", "suggestion"]).toContain(rule.meta.type);
    expect(rule.meta.docs).toBeDefined();
    expect(rule.meta.docs.description).toBeDefined();
    expect(rule.meta.schema).toBeDefined();
  }
});

test("plugin.rules exports have create function", () => {
  for (const [_name, rule] of Object.entries(plugin.rules)) {
    const isFunction = typeof rule.create === "function";

    expect(isFunction).toBe(true);
  }
});

// ── Plugin Export ───────────────────────────────────────────────────────────────────────────────

test("plugin has proper meta", () => {
  expect(plugin.meta.name).toBe("@cssdoc/eslint-plugin");
  expect(plugin.meta.version).toBe(packageMetadata.version);
});

test("plugin has configs object", () => {
  expect(plugin.configs).toBeTypeOf("object");
});

test("plugin has rules object", () => {
  expect(plugin.rules).toBeTypeOf("object");
});
