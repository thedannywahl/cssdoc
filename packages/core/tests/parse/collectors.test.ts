import { expect, test } from "vite-plus/test";

import { CssDocConfiguration } from "../../src/configuration.ts";
import { parseCssDocs } from "../../src/parse.ts";

test("an inline /* */ comment above a rule becomes the modifier's description (default append)", () => {
  const [alert] = parseCssDocs(
    [
      "/**",
      " * @component alert - An alert.",
      " */",
      ".alert {}",
      "/* Opt out of the default elevation. */",
      ".alert.-without-shadow {}",
    ].join("\n"),
    { modifierConvention: "rscss" },
  );

  expect(alert.modifiers.find((m) => m.name === "-without-shadow")?.description).toBe(
    "Opt out of the default elevation.",
  );
});

test("inlineComments mode controls how an inline comment combines with @modifier prose", () => {
  const css = [
    "/**",
    " * @component alert - An alert.",
    " * @modifier -x — Tag prose.",
    " */",
    ".alert {}",
    "/* Inline note. */",
    ".alert.-x {}",
  ].join("\n");
  const desc = (mode: "append" | "prepend" | "replace" | "ignore") => {
    const cfg = new CssDocConfiguration();
    cfg.setModifierConvention("rscss");
    cfg.setInlineComments(mode);
    return parseCssDocs(css, { configuration: cfg })[0].modifiers.find((m) => m.name === "-x")
      ?.description;
  };

  expect(desc("append")).toBe("Tag prose.\n\nInline note.");
  expect(desc("prepend")).toBe("Inline note.\n\nTag prose.");
  expect(desc("replace")).toBe("Inline note.");
  expect(desc("ignore")).toBe("Tag prose.");
});

test("inline comment modes apply to part pseudo descriptions", () => {
  const css = `/** @component card
 * @pseudo .card__body::before - Tag prose.
 */ .card {}
/* Inline note. */
.card__body::before {}`;
  const description = (mode: "append" | "prepend" | "replace" | "ignore") => {
    const configuration = new CssDocConfiguration();
    configuration.setInlineComments(mode);
    return parseCssDocs(css, { configuration })[0].parts[0].pseudoElements?.[0].description;
  };

  expect(description("append")).toBe("Tag prose.\n\nInline note.");
  expect(description("prepend")).toBe("Inline note.\n\nTag prose.");
  expect(description("replace")).toBe("Inline note.");
  expect(description("ignore")).toBe("Tag prose.");
});

test("inlineComments: ignore still parses inline references, not removed legends", () => {
  const cfg = new CssDocConfiguration();
  cfg.setInlineComments("ignore");
  const [card] = parseCssDocs(
    [
      "/**",
      " * @component card - A card.",
      " * @ref 2",
      " */",
      ".card {}",
      "/* @annotations",
      "1. Reserved for future use",
      "2. Focus ring must be visible",
      "*/",
      ".card.-x {}",
      "/* @annotations",
      "3. Legacy reset path",
      "@ref 3",
      "*/",
      ".card.-y {}",
      "/* Plain comment ignored for prose. */",
      ".card.-z {}",
    ].join("\n"),
    { configuration: cfg, modifierConvention: "rscss" },
  );

  expect(card.annotations).toEqual([]);
  expect(card.refs).toEqual([2, 3]);
  expect(card.modifiers.find((m) => m.name === "-z")?.description).toBeUndefined();
});

test("inline @todo comments collect record to-dos, distinct from descriptions", () => {
  const [alert] = parseCssDocs(
    [
      "/**",
      " * @component alert - An alert.",
      " * @remarks todo - migrate to logical properties",
      " */",
      "/* Describes nothing — the base rule defines no member. */",
      ".alert {}",
      "/* @todo make -x responsive */",
      ".alert.-x {}",
    ].join("\n"),
    { modifierConvention: "rscss" },
  );

  expect(alert.todos).toEqual(["make -x responsive"]);
  expect(alert.prose).toContainEqual(
    expect.objectContaining({
      remarkKind: "todo",
      text: "migrate to logical properties",
      private: true,
    }),
  );
  // A `@todo` comment is a note, not the member's description; the base-rule comment attaches to nothing.
  expect(alert.modifiers.find((m) => m.name === "-x")?.description).toBeUndefined();
});
