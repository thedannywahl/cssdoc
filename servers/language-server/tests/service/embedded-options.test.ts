import { createOxcEmbeddedOptions } from "@cssdoc/embedded-estree/oxc";
import { createIndex } from "@cssdoc/index";
import { DEFAULT_RULE_SEVERITIES } from "@cssdoc/providers";
import { expect, test, vi } from "vite-plus/test";

import { CssDocLanguageService } from "../../src/service.ts";
import type { EmbeddedOptionsProvider } from "../../src/service/embedded-options.ts";

test("rechecks generated-root ownership when an open template tag changes", () => {
  const service = new CssDocLanguageService(
    createIndex(""),
    DEFAULT_RULE_SEVERITIES,
    createOxcEmbeddedOptions,
  );
  const path = "/app/card.ts";
  const styled =
    "/** @component card\n * @cssstate :disabled - Disabled.\n */\nconst Card = styled`&:disabled { color: red; }`;";
  const composition = styled.replace("styled`", "css   `");
  service.openDocument(path);

  expect(service.diagnostics(styled, "typescript", path).map((item) => item.code)).not.toContain(
    "surface-not-found",
  );
  expect(service.diagnostics(composition, "typescript", path).map((item) => item.code)).toContain(
    "surface-not-found",
  );
  expect(service.diagnostics(styled, "typescript", path).map((item) => item.code)).not.toContain(
    "surface-not-found",
  );

  service.closeDocument(path);
});

test("reports opt-in undocumented template selectors at host source positions", () => {
  const service = new CssDocLanguageService(
    createIndex(""),
    { ...DEFAULT_RULE_SEVERITIES, "undocumented-template-selector": "error" },
    createOxcEmbeddedOptions,
  );
  const text = [
    'const label = "😀";',
    "const Button = styled.button`color:red;`;",
    "const Card = styled.div`${Button}:hover .card {}`;",
  ].join("\r\n");
  const diagnostic = service
    .diagnostics(text, "typescript", "/app/card.ts")
    .find((item) => item.code === "undocumented-template-selector");
  const character = text.split("\r\n")[2].indexOf("${Button}");

  expect(diagnostic).toMatchObject({
    severity: 1,
    range: { start: { line: 2, character }, end: { line: 2, character: character + 9 } },
  });
});

test("navigates local selector interpolations without a project configuration", () => {
  const service = new CssDocLanguageService(
    createIndex(""),
    DEFAULT_RULE_SEVERITIES,
    createOxcEmbeddedOptions,
  );
  const path = "/app/card.ts";
  const text = [
    "/** @component button {@private} - Local button. */",
    "const Button = styled.button`.button {}`;",
    "/** @component card */",
    "const Card = styled.div`${Button}:hover .card {}`;",
  ].join("\n");
  const position = { line: 3, character: text.split("\n")[3].indexOf("${Button}") + 3 };
  service.openDocument(path);

  expect(service.hover(text, position, path, "typescript")?.contents).toContain("Local button.");
  expect(service.definition(text, position, path, "typescript")).toMatchObject({
    uri: path,
    range: { start: { line: 0 } },
  });
  expect(
    service.definition(text.replace("${Button}", "${Unknown}"), position, path, "typescript"),
  ).toBeUndefined();

  service.closeDocument(path);
});

test("injected interpolation resolution is used for embedded diagnostics", () => {
  const provider: EmbeddedOptionsProvider = () => ({
    resolveInterpolations: (source, projection) =>
      projection.interpolations.map(({ start, end }) => ({
        start,
        end,
        kind: "literal",
        value: source.includes('"wide"') ? "wide" : "small",
      })),
  });
  const service = new CssDocLanguageService(createIndex(""), DEFAULT_RULE_SEVERITIES, provider);
  const path = "/app/card.ts";
  const text =
    'const size = "wide"; const style = css`/** @component card\n * @modifier .card--wide - Wide.\n */ .card {} .card--${size} {}`;';
  service.openDocument(path);

  expect(
    service.diagnostics(text, "typescript", path).some((item) => item.code === "surface-not-found"),
  ).toBe(false);
  expect(
    new CssDocLanguageService(createIndex(""))
      .diagnostics(text, "typescript", path)
      .some((item) => item.code === "surface-not-found"),
  ).toBe(true);
  expect(
    service
      .diagnostics(text.replace('"wide"', '"small"'), "typescript", path)
      .some((item) => item.code === "surface-not-found"),
  ).toBe(true);
});

test("propagates unexpected scanner errors", () => {
  const provider: EmbeddedOptionsProvider = () => ({
    scanJavaScript: () => {
      throw new TypeError("Bad scanner");
    },
  });
  const service = new CssDocLanguageService(createIndex(""), DEFAULT_RULE_SEVERITIES, provider);

  expect(() => service.diagnostics("const value = 1;", "typescript", "/app/card.ts")).toThrow(
    "Bad scanner",
  );
});

test("reports invalid host syntax and releases parser options on close", () => {
  const provider = vi.fn<EmbeddedOptionsProvider>(() => ({
    scanJavaScript: () => {
      throw new SyntaxError("Incomplete host");
    },
  }));
  const service = new CssDocLanguageService(createIndex(""), DEFAULT_RULE_SEVERITIES, provider);
  const path = "/app/card.ts";
  const text = "const style = css`/** @component card */ .card {}`;";
  service.openDocument(path);

  const diagnostic = service
    .diagnostics(text, "typescript", path)
    .find((item) => item.code === "cssdoc-host-parser");

  expect(diagnostic?.message).toContain("Incomplete host");

  service.diagnostics(text, "typescript", path);

  expect(provider).toHaveBeenCalledOnce();

  service.closeDocument(path);
  service.openDocument(path);
  service.diagnostics(text, "typescript", path);

  expect(provider).toHaveBeenCalledTimes(2);
});
