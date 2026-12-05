import { createIndex } from "@cssdoc/index";
import { expect, test } from "vite-plus/test";

import { CssDocLanguageService } from "../src/service.ts";

test("inlay hints target exact var references, not prefixes, comments, or strings", () => {
  const css = `/** @component card */
.card {
  color: var(--a);
  border-color: var(--ab, var(--a));
  content: "var(--a)";
  /* var(--a) */
}
@property --a { syntax: "<color>"; inherits: false; initial-value: red; }
@property --ab { syntax: "<length>"; inherits: false; initial-value: 0px; }`;
  const service = new CssDocLanguageService(createIndex(css));
  const hints = service.inlayHints(css);

  expect(hints.map(({ position, label }) => [position.line, position.character, label])).toEqual([
    [2, 13, "<color>"],
    [3, 20, "<length>"],
    [3, 30, "<color>"],
  ]);
  expect(hints[0].tooltip).toContain("Initial value: red");
  expect(
    service.inlayHints(css, undefined, {
      start: { line: 3, character: 0 },
      end: { line: 4, character: 0 },
    }),
  ).toEqual(hints.slice(1));
});

test("inlay hints ignore non-CSS content in embedded documents", () => {
  const css = `/** @component card */
.card { color: var(--tone); }
@property --tone { syntax: "<color>"; inherits: false; initial-value: red; }`;
  const service = new CssDocLanguageService(createIndex(css));
  const host = `<script>const text = "var(--tone)";</script>\n<style>${css}</style>`;
  const hints = service.inlayHints(host, undefined, undefined, "vue");

  expect(hints).toHaveLength(1);
  expect(hints[0].position.line).toBe(2);
});

test("inlay hints require a complete var name argument", () => {
  const css = `/** @component card */
.card {
  color: var(--tone extra);
  border-color: var(--tone /* comment */, var(--tone));
}
@property --tone { syntax: "<color>"; inherits: false; initial-value: red; }`;
  const service = new CssDocLanguageService(createIndex(css));
  const hints = service.inlayHints(css);

  expect(hints.map(({ position }) => position.line)).toEqual([3, 3]);
});

test.each(["scss", "less"])(
  "inlay hints skip %s line comments without swallowing later CSS",
  (dialect) => {
    const css = `/** @component card */
.card {
  // var(--tone) url(
  color: var(--tone); // var(--tone)
  background: url(https://example.test/var(--tone));
  content: "// var(--tone)";
  border-color: var(// ignored
    --tone // ignored
  );
}
@property --tone { syntax: "<color>"; inherits: false; initial-value: red; }`;
    const service = new CssDocLanguageService(
      createIndex(`/** @component card */
.card { color: var(--tone); }
@property --tone { syntax: "<color>"; inherits: false; initial-value: red; }`),
    );
    const hints = service.inlayHints(css, `card.${dialect}`, undefined, dialect);

    expect(hints.map(({ position }) => position.line)).toEqual([3, 7]);
  },
);

test("inlay hints recognize line comments in embedded SCSS", () => {
  const css = `/** @component card */
.card { color: var(--tone); }
@property --tone { syntax: "<color>"; inherits: false; initial-value: red; }`;
  const service = new CssDocLanguageService(createIndex(css));
  const host = `<style lang="scss">
// var(--tone) url(
.card { color: var(--tone); }
</style>`;

  expect(
    service.inlayHints(host, "card.vue", undefined, "vue").map(({ position }) => position.line),
  ).toEqual([2]);
});
