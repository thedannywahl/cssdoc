import { CssDocConfiguration, CssDocTagDefinition, parseCssDocs } from "@cssdoc/core";
import * as dialectApi from "@cssdoc/dialects";
import * as indexApi from "@cssdoc/index";
import { createIndex, indexFromEntries } from "@cssdoc/index";
import { lintCssDocs } from "@cssdoc/lint-core";
import { DEFAULT_RULE_SEVERITIES, resolveRuleSeverities } from "@cssdoc/providers";
import { expect, test, vi } from "vite-plus/test";

import { hoverPlaintext } from "../src/plaintext.ts";
import { CssDocLanguageService } from "../src/service.ts";

const CSS = `
/**
 * @component button - The primary action control.
 * @modifier -color-secondary — A lower-emphasis action.
 * @modifier -variant-old {@deprecated} {@replacement -color-secondary}
 */
.button { color: red; }
.button.-color-secondary { color: blue; }
.button.-variant-old { color: gray; }
@property --button-radius { syntax: "<length>"; inherits: false; initial-value: 4px; }
`;

const sharedService = new CssDocLanguageService(
  createIndex(CSS, { file: "components.css", modifierConvention: "rscss" }),
);
const summaryWarnSeverities = resolveRuleSeverities({ "missing-summary": "warn" });

// Single-line helper: cursor at `character` on line 0.
const positionAt = (character: number) => ({ line: 0, character });

test("open document analysis is reused and invalidated by edits, configuration, and close", () => {
  const index = createIndex("");
  const svc = new CssDocLanguageService(index);
  const path = "/app/card.css";
  const firstConfig = new CssDocConfiguration();
  const scope = {
    dir: "/app",
    index,
    severities: DEFAULT_RULE_SEVERITIES,
    naming: {},
    configuration: firstConfig,
  };
  svc.setScopes([scope]);
  svc.openDocument(path);
  const create = vi.spyOn(indexApi, "createIndex");
  const valueSites = vi.spyOn(indexApi, "cssValueSites");
  const originalResolveParser = dialectApi.resolveParser;
  const parse = vi.fn<dialectApi.CssParse>(originalResolveParser("css"));
  const resolveParser = vi.spyOn(dialectApi, "resolveParser").mockReturnValue(parse);
  try {
    const source = `/** @component card - Card. */
@property --size { syntax: "<length>"; inherits: false; initial-value: 1px; }
.card { --size: blue; }`;
    const first = svc.diagnostics(source, "css", path);
    expect(first.some((diagnostic) => diagnostic.code === "invalid-property-value")).toBe(true);
    expect(svc.diagnostics(source, "css", path)).toEqual(first);
    expect(create).toHaveBeenNthCalledWith(1, source, expect.anything());
    expect(valueSites.mock.calls.filter(([input]) => input === source)).toHaveLength(1);
    expect(parse.mock.calls.filter(([input]) => input === source)).toHaveLength(1);
    const edited = source.replace("blue", "2px");
    expect(
      svc.diagnostics(edited, "css", path).some((d) => d.code === "invalid-property-value"),
    ).toBe(false);
    expect(create).toHaveBeenCalledTimes(2);
    expect(valueSites).toHaveBeenCalledTimes(2);
    svc.setScopes([{ ...scope, configuration: new CssDocConfiguration() }]);
    svc.diagnostics(edited, "css", path);
    expect(create).toHaveBeenCalledTimes(3);
    expect(valueSites).toHaveBeenCalledTimes(3);
    svc.closeDocument(path);
    svc.openDocument(path);
    svc.diagnostics(edited, "css", path);
    expect(create).toHaveBeenCalledTimes(4);
    expect(valueSites).toHaveBeenCalledTimes(4);
  } finally {
    create.mockRestore();
    valueSites.mockRestore();
    resolveParser.mockRestore();
  }
});

test("plaintext hover preserves readable structure and link destinations", () => {
  const markdown = [
    "# Button",
    "",
    "Use [the guide](https://example.com) and `--button-gap`.",
    "",
    "- First",
    "- Second",
    "",
    "```css",
    ".button { color: red; }",
    "```",
  ].join("\n");
  expect(hoverPlaintext(markdown)).toBe(
    "Button\nUse the guide (https://example.com) and --button-gap.\n\n- First\n- Second\n\n.button { color: red; }",
  );
});

test("CSS diagnostics honor the configured unused-expectation severity", () => {
  const index = createIndex("");
  const svc = new CssDocLanguageService(index);
  const source = "/* cssdoc-expect-error missing-summary */\n.plain {}";
  for (const [setting, severity] of [
    ["off", undefined],
    ["warn", 2],
    ["error", 1],
  ] as const) {
    svc.setScopes([
      {
        dir: "/app",
        index,
        severities: resolveRuleSeverities({ "cssdoc-directive": setting }),
        naming: {},
      },
    ]);
    expect(
      svc.diagnostics(source, "css", "/app/test.css").find((d) => d.code === "cssdoc-directive")
        ?.severity,
    ).toBe(severity);
  }
});

test("CSS diagnostics match lint-core for authoring, values, and directives", () => {
  const source = `/**
 * @component slider
 */
@property --track { syntax: "<length>"; inherits: false; initial-value: 4px; }
.slider {
  --track: blue;
  /* cssdoc-disable-next-line invalid-property-value */
  --track: green;
}`;
  const rules = { "missing-summary": "error" } as const;
  const service = new CssDocLanguageService(createIndex(""));
  service.setRuleSeverities(resolveRuleSeverities(rules));
  const expected = lintCssDocs(source, { rules }).map((diagnostic) => ({
    code: diagnostic.rule,
    message: diagnostic.message,
    severity: diagnostic.severity === "error" ? 1 : 2,
    range: diagnostic.span
      ? {
          start: {
            line: diagnostic.span.start.line - 1,
            character: diagnostic.span.start.column - 1,
          },
          end: {
            line: diagnostic.span.end.line - 1,
            character: diagnostic.span.end.column - 1,
          },
        }
      : { start: positionAt(0), end: positionAt(0) },
  }));
  expect(expected.some((diagnostic) => diagnostic.code === "missing-summary")).toBe(true);
  expect(
    expected.filter((diagnostic) => diagnostic.code === "invalid-property-value"),
  ).toHaveLength(1);
  expect(service.diagnostics(source, "css", "/app/slider.css")).toEqual(expected);
});

test("CSS syntax errors are surfaced without crashing the editor", () => {
  const service = new CssDocLanguageService(createIndex(""));
  const diagnostics = service.diagnostics("\n.card { color:", "css", "/app/card.css");
  expect(diagnostics).toHaveLength(1);
  expect(diagnostics[0].code).toBe("cssdoc-parser");
  expect(diagnostics[0].severity).toBe(1);
  expect(diagnostics[0].message).toContain("Unclosed block");
  expect(diagnostics[0].range).toEqual({
    start: { line: 1, character: 0 },
    end: { line: 1, character: 0 },
  });
});

test("CSS diagnostics apply the scope's membership reciprocity policy", () => {
  const source = `/** @component tabs
 * @member tab
 */
.tabs {}
/** @component tab */
.tab {}`;
  const index = createIndex(source);
  const service = new CssDocLanguageService(index);
  for (const reciprocity of ["infer", "require"] as const) {
    service.setScopes([
      {
        dir: "/app",
        index,
        severities: resolveRuleSeverities({ "missing-membership-reciprocity": "error" }),
        naming: {},
        membership: { reciprocity },
      },
    ]);
    expect(
      service
        .diagnostics(source, "css", "/app/test.css")
        .some((diagnostic) => diagnostic.code === "missing-membership-reciprocity"),
    ).toBe(reciprocity === "require");
  }
});

test("consumer diagnostics apply file-specific severities from the relevant scope", () => {
  const svc = new CssDocLanguageService(createIndex(""));
  const index = createIndex(CSS, { modifierConvention: "rscss" });
  svc.setScopes([
    {
      dir: "/app",
      index,
      severities: resolveRuleSeverities({ "deprecated-modifier": "error" }),
      severitiesForFile: (path) =>
        resolveRuleSeverities({
          "deprecated-modifier": path.endsWith("ignored.html") ? "off" : "warn",
        }),
      naming: {},
    },
  ]);
  const source = '<button class="button -variant-old"></button>';
  expect(svc.diagnostics(source, "html", "/app/ignored.html")).toEqual([]);
  expect(
    svc
      .diagnostics(source, "html", "/app/checked.html")
      .find((d) => d.code === "deprecated-modifier")?.severity,
  ).toBe(2);
});

test("consumer property hover and definition use source indexes and refresh with the project", () => {
  const service = new CssDocLanguageService(createIndex(""));
  const first = createIndex(
    '/** @component card */ @property --card-gap { syntax: "<length>"; inherits: false; initial-value: 4px; } .card {}',
    { file: "/app/card.css" },
  );
  service.setIndex(first);
  const markup = '<div style="gap: var(--card-gap)"></div>';
  const position = positionAt(markup.indexOf("--card-gap") + 2);
  expect(service.hover(markup, position)?.contents).toContain("--card-gap");
  expect(service.definition(markup, position)?.uri).toBe("/app/card.css");
  service.setIndex(createIndex(""));
  expect(service.hover(markup, position)).toBeUndefined();
  expect(service.definition(markup, position)).toBeUndefined();
});

test("workspace scope selection doesn't expose another workspace's records", () => {
  const service = new CssDocLanguageService(createIndex(""));
  const index = createIndex("/** @component card */ .card {}", { file: "/app/card.css" });
  service.setScopes([
    { dir: "/app", workspaceRoot: "/app", index, severities: DEFAULT_RULE_SEVERITIES, naming: {} },
  ]);
  const markup = '<div class="card"></div>';
  const position = positionAt(markup.indexOf("card") + 1);
  expect(service.hover(markup, position, "/app/page.html", "html")?.contents).toContain("card");
  expect(service.hover(markup, position, "/other/page.html", "html")).toBeUndefined();
  expect(service.definition(markup, position, "/other/page.html", "html")).toBeUndefined();
  service.setScopes([
    { dir: "/app", workspaceRoot: "/app", index, severities: DEFAULT_RULE_SEVERITIES, naming: {} },
    { dir: "", index, severities: DEFAULT_RULE_SEVERITIES, naming: {} },
  ]);
  expect(service.hover(markup, position, "/other/page.html", "html")?.contents).toContain("card");
});

test.each([
  ["javascript", "const styles = css`/** @", "`;"],
  ["javascriptreact", "const styles = css`/** @", "`;"],
  ["typescript", "const styles = css`/** @", "`;"],
  ["markdown", "```css\n/** @", "\n```"],
  ["mdx", "```css\n/** @", "\n```"],
])("recognizes %s embedded CSS without a file extension", (languageId, before, after) => {
  const service = new CssDocLanguageService(createIndex(""));
  const text = `${before}${after}`;
  const lines = before.split("\n");
  const position = { line: lines.length - 1, character: lines.at(-1)!.length };
  expect(
    service.completions(text, position, undefined, languageId).map((item) => item.label),
  ).toContain("@component");
});

test("malformed authoring CSS returns no hover or definition instead of throwing", () => {
  const service = new CssDocLanguageService(createIndex(""));
  const css = ".card { color:";
  expect(service.hover(css, positionAt(2), "/app/card.css", "css")).toBeUndefined();
  expect(service.definition(css, positionAt(2), "/app/card.css", "css")).toBeUndefined();
});

test("completions in a class attribute suggest the component's modifiers", () => {
  const text = `<button class="button ">x</button>`;
  const labels = sharedService
    .completions(text, positionAt(text.indexOf('">')))
    .map((c) => c.label);
  expect(labels).toEqual(expect.arrayContaining(["-color-secondary", "-variant-old"]));
});

test("completions retain quote and offset handling for JSX className values", () => {
  const text = `<Button className={'button '} />`;
  const labels = sharedService.completions(text, positionAt(text.indexOf("'}")));
  expect(labels.map((c) => c.label)).toContain("-color-secondary");
});

test("completions carry sortText so a @global modifier sorts after the component's own", () => {
  const css = `
/**
 * @component button - Button.
 * @modifier -size-sm — Small.
 */
.button {}
.button.-size-sm {}

/**
 * @utility theme
 * @global
 * @modifier -density-compact — Reduces padding everywhere.
 */
.theme {}
.theme.-density-compact {}
`;
  const svc = new CssDocLanguageService(createIndex(css, { modifierConvention: "rscss" }));
  const text = `<button class="button ">x</button>`;
  const completions = svc.completions(text, positionAt(text.indexOf('">')));
  const direct = completions.find((c) => c.label === "-size-sm");
  const global = completions.find((c) => c.label === "-density-compact");
  expect(typeof direct?.sortText === "string" && direct.sortText.length > 0).toBe(true);
  expect(typeof global?.sortText === "string" && global.sortText.length > 0).toBe(true);
  expect(direct!.sortText! < global!.sortText!).toBe(true);
});

test("completions after var(--…) suggest declared custom properties", () => {
  const text = `.x { color: var(--i`;
  const labels = sharedService.completions(text, positionAt(text.length)).map((c) => c.label);
  expect(labels).toContain("--button-radius");
});

test("property completions use project author views and public provider views", () => {
  const own = createIndex(`/** @component card
 * @property --project-tone - See {@link component:secret}.
 */ .card {}
@property --project-tone { syntax: "*"; inherits: true; initial-value: red; }
/** @component secret {@private} */ .secret {}`);
  const provider = parseCssDocs(`/** @component widget
 * @property --provider-tone - See {@link component:hidden}.
 */ .widget {}
@property --provider-tone { syntax: "*"; inherits: true; initial-value: red; }
/** @component hidden {@private} */ .hidden {}`);
  const svc = new CssDocLanguageService(own);
  svc.setScopes([
    {
      dir: "/app",
      index: own,
      siblingIndex: indexFromEntries([...own.entries, ...provider]),
      severities: DEFAULT_RULE_SEVERITIES,
      naming: {},
    },
  ]);
  const text = ".x { color: var(--";
  const completions = svc.completions(text, positionAt(text.length), "/app/page.css", "css");
  expect(completions.find((item) => item.label === "--project-tone")?.documentation).toContain(
    "[secret](/secret.md)",
  );
  const providerDocumentation = completions.find(
    (item) => item.label === "--provider-tone",
  )?.documentation;
  expect(providerDocumentation).toContain("reference");
  expect(providerDocumentation).not.toContain("hidden");
});

test("class completions include a governing scope's provider records and modifiers", () => {
  const provider = parseCssDocs(
    "/**\n * @component widget\n * @modifier quiet Quiet mode.\n */\n.widget {}\n.widget--quiet {}",
  );
  const own = createIndex("");
  const svc = new CssDocLanguageService(own);
  svc.setScopes([
    {
      dir: "/app",
      index: own,
      siblingIndex: indexFromEntries(provider),
      severities: DEFAULT_RULE_SEVERITIES,
      naming: {},
    },
  ]);
  const emptyClass = '<div class="">';
  expect(
    svc.completions(emptyClass, positionAt(12), "/app/page.html", "html").map((c) => c.label),
  ).toContain("widget");
  const withBase = '<div class="widget ">';
  expect(
    svc
      .completions(withBase, positionAt(withBase.indexOf('">')), "/app/page.html", "html")
      .map((c) => c.label),
  ).toContain("widget--quiet");
});

test("class completions label project internals and suppress private provider documentation", () => {
  const own = createIndex(`/** @component card {@private} - Project card. */ .card {}
/** @component button - Public button. */ .button {}`);
  const provider = parseCssDocs(`/** @component widget - See {@link component:hidden}. */ .widget {}
/** @component hidden {@private} */ .hidden {}`);
  const svc = new CssDocLanguageService(own);
  svc.setScopes([
    {
      dir: "/app",
      index: own,
      siblingIndex: indexFromEntries([...own.entries, ...provider]),
      severities: DEFAULT_RULE_SEVERITIES,
      naming: {},
    },
  ]);
  const markup = '<div class="">';
  const completions = svc.completions(markup, positionAt(12), "/app/page.html", "html");
  const card = completions.find((item) => item.label === "card");
  const button = completions.find((item) => item.label === "button");
  const widget = completions.find((item) => item.label === "widget");
  expect(card?.detail).toContain("Internal");
  expect(card?.sortText).toBe("1-card");
  expect(button?.sortText).toBe("0-button");
  expect(widget?.documentation).not.toContain("hidden");
  expect(completions.some((item) => item.label === "hidden")).toBe(false);
});

test("hover on a modifier token shows its documentation", () => {
  const text = `<button class="button -color-secondary">x</button>`;
  const hover = sharedService.hover(text, positionAt(text.indexOf("-color-secondary") + 2));
  expect(hover?.contents).toContain("A lower-emphasis action.");
});

test("project hovers show labeled private guidance while provider hovers stay public", () => {
  const own = createIndex(`/** @component card {@private} - Project card.
 * @remarks {@private} - Project secret.
 * @example docs {@private} - Project example.
 */ .card {}`);
  const provider = parseCssDocs(`/** @component widget - Provider card.
 * @remarks {@private} - Provider secret.
 * @example docs {@private} - Provider example.
 */ .widget {}`);
  const svc = new CssDocLanguageService(own);
  svc.setScopes([
    {
      dir: "/app",
      index: own,
      siblingIndex: indexFromEntries([...own.entries, ...provider]),
      severities: DEFAULT_RULE_SEVERITIES,
      naming: {},
    },
  ]);
  const projectMarkup = '<div class="card">';
  const projectHover = svc.hover(projectMarkup, positionAt(13), "/app/page.html", "html")?.contents;
  expect(projectHover).toContain("Internal");
  expect(projectHover).toContain("Private, not published");
  expect(projectHover).toContain("Project secret");
  expect(projectHover).toContain("Project example");
  const providerMarkup = '<div class="widget">';
  const providerHover = svc.hover(
    providerMarkup,
    positionAt(13),
    "/app/page.html",
    "html",
  )?.contents;
  expect(providerHover).toContain("Provider card");
  expect(providerHover).not.toContain("Provider secret");
  expect(providerHover).not.toContain("Provider example");
});

test("modifier hovers use author visibility for project records and public visibility for providers", () => {
  const own = createIndex(`/** @component card
 * @modifier .card--busy - See {@link component:secret}.
 */ .card {} .card--busy {}
/** @component secret {@private} */ .secret {}`);
  const provider = parseCssDocs(`/** @component widget
 * @modifier .widget--busy - See {@link component:hidden}.
 */ .widget {} .widget--busy {}
/** @component hidden {@private} */ .hidden {}`);
  const svc = new CssDocLanguageService(own);
  svc.setScopes([
    {
      dir: "/app",
      index: own,
      siblingIndex: indexFromEntries([...own.entries, ...provider]),
      severities: DEFAULT_RULE_SEVERITIES,
      naming: {},
    },
  ]);
  const projectMarkup = '<div class="card card--busy">';
  const projectHover = svc.hover(projectMarkup, positionAt(22), "/app/page.html", "html")?.contents;
  expect(projectHover).toContain("[secret](/secret.md)");
  const providerMarkup = '<div class="widget widget--busy">';
  const providerHover = svc.hover(
    providerMarkup,
    positionAt(26),
    "/app/page.html",
    "html",
  )?.contents;
  expect(providerHover).toContain("reference");
  expect(providerHover).not.toContain("hidden");
  const projectCompletionText = '<div class="card ">';
  const projectCompletion = svc
    .completions(projectCompletionText, positionAt(17), "/app/page.html", "html")
    .find((item) => item.label === "card--busy");
  expect(projectCompletion?.documentation).toContain("[secret](/secret.md)");
  const providerCompletionText = '<div class="widget ">';
  const providerCompletion = svc
    .completions(providerCompletionText, positionAt(19), "/app/page.html", "html")
    .find((item) => item.label === "widget--busy");
  expect(providerCompletion?.documentation).not.toContain("hidden");
});

test("project property hovers resolve links to private project records", () => {
  const css = `/** @component card
 * @property --tone - See {@link component:secret}.
 */ .card { color: var(--tone); }
@property --tone { syntax: "*"; inherits: true; initial-value: red; }
/** @component secret {@private} */ .secret {}`;
  const svc = new CssDocLanguageService(createIndex(css));
  const hover = svc.hover(css, positionAt(css.indexOf("var(--tone)") + 6), "/app/card.css", "css");
  expect(hover?.contents).toContain("[secret](/secret.md)");
});

test("hover filters examples from providers without changing the existing section controls", () => {
  const providerEntries = parseCssDocs(`
/** @component widget
 * @example docs, demo -
 * <button>Shared</button>
 * @example demo -
 * <button>Interactive</button>
 * @example a11y -
 * <button>Audit fixture</button>
 * @example -
 * <button>Unlabeled</button>
 */
.widget {}
`);
  const svc = new CssDocLanguageService(createIndex(""));
  svc.setScopes([
    {
      dir: "/app",
      index: createIndex(""),
      siblingIndex: indexFromEntries(providerEntries),
      severities: DEFAULT_RULE_SEVERITIES,
      naming: {},
    },
  ]);
  const markup = `<div class="widget">`;
  const pos = positionAt(markup.indexOf("widget"));
  const filter = { labels: ["docs"], includeUnlabeled: false };
  const card = svc.hover(markup, pos, "/app/page.html", "html", filter)?.contents;
  expect(card).toContain("**$(book) Example**");
  expect(card).toContain("Shared");
  expect(card).not.toMatch(/Interactive|Audit fixture|Unlabeled|labels=\[/u);

  const css = ".widget {}";
  expect(svc.hover(css, positionAt(2), "/app/page.css", "css", filter)?.contents).toContain(
    "Shared",
  );
  expect(svc.hover(css, positionAt(2), "/app/page.css", "css", filter)?.contents).not.toContain(
    "Interactive",
  );
  expect(
    svc.hover(markup, pos, "/app/page.html", "html", { ...filter, labels: [] })?.contents,
  ).not.toContain("$(book) Example");

  svc.setHoverDetail("custom", { examples: "off" });
  expect(svc.hover(markup, pos, "/app/page.html", "html", filter)?.contents).not.toContain(
    "Shared",
  );
});

test("hover on @ref shows its local annotation text", () => {
  const text = [
    "/**",
    " * @component card - A card.",
    " * @annotation 1 - Focus ring is mandatory.",
    " * @ref 1.",
    " */",
    ".card {}",
  ].join("\n");
  const idx = text.indexOf("@ref 1") + 5;
  const before = text.slice(0, idx);
  const pos = {
    line: before.split("\n").length - 1,
    character: idx - (before.lastIndexOf("\n") + 1),
  };
  const svc = new CssDocLanguageService(createIndex(text));
  const hover = svc.hover(text, pos, "card.css", "css");
  expect(hover?.contents).toContain("@ref 1");
  expect(hover?.contents).toContain("Focus ring is mandatory.");
  expect(hover?.contents).toContain("$(symbol-numeric)");
  svc.setHoverPresentation("markdown");
  expect(svc.hover(text, pos, "card.css", "css")?.contents).not.toContain("$(symbol-numeric)");
});

test("definition on a modifier token points at its rule in the CSS file", () => {
  const text = `<button class="button -color-secondary">x</button>`;
  const def = sharedService.definition(text, positionAt(text.indexOf("-color-secondary") + 2));
  expect(def?.uri).toBe("components.css");
  expect(def?.range.start.line).toBe(7); // 0-based; the rule is on line 8
});

test("diagnostics flag unknown and deprecated modifiers, with a quick-fix for the deprecation", () => {
  const text = `<button class="button -bogus -variant-old">x</button>`;
  const diags = sharedService.diagnostics(text);
  expect(diags.map((d) => d.code)).toEqual(
    expect.arrayContaining(["unknown-modifier", "deprecated-modifier"]),
  );
  const actions = sharedService.codeActions(diags);
  expect(actions[0].title).toBe("Replace with .-color-secondary");
  expect(actions[0].edit.newText).toBe("-color-secondary");
});

const BEM_CSS = `
/**
 * @component card - A surface.
 * @modifier card--featured — A promoted card.
 */
.card { color: red; }
.card--featured { color: blue; }
`;

test("BEM (default): diagnostics flag an undocumented suffix modifier at Warning", () => {
  const svc = new CssDocLanguageService(createIndex(BEM_CSS));
  const diags = svc.diagnostics(`<div class="card card--bogus">x</div>`);
  const unknown = diags.find((d) => d.code === "unknown-modifier");
  expect(unknown?.severity).toBe(2); // Warning
  expect(unknown?.message).toContain(".card--bogus");
});

test("diagnostics flag disallowed-element when @element constraints exclude the host tag", () => {
  const css = `
/**
 * @component button - A primary action.
 * @element button
 */
.button {}`;
  const svc = new CssDocLanguageService(createIndex(css));
  const diags = svc.diagnostics(`<div class="button"></div>`, "html");
  expect(diags.some((d) => d.code === "disallowed-element")).toBe(true);
  expect(svc.diagnostics(`<button class="button"></button>`, "html")).toEqual([]);

  const strict = new CssDocLanguageService(createIndex(css));
  strict.setScopes([
    {
      dir: "/",
      index: createIndex(css),
      severities: { ...DEFAULT_RULE_SEVERITIES, "disallowed-element": "error" },
      naming: {},
    },
  ]);
  const sev = strict
    .diagnostics(`<div class="button"></div>`, "html")
    .find((d) => d.code === "disallowed-element")?.severity;
  expect(sev).toBe(1);
});

test("class usage is checked in JSX className, Vue :class, and Svelte class:name", () => {
  const svc = new CssDocLanguageService(createIndex(BEM_CSS));
  // JSX className brace with a string literal.
  expect(
    svc
      .diagnostics(`<button className={clsx("card", "card--bogus")} />`, "typescriptreact")
      .some((d) => d.code === "unknown-modifier" && d.message.includes(".card--bogus")),
  ).toBe(true);
  // Vue :class array literal (static class carries the base).
  expect(
    svc
      .diagnostics(`<div class="card" :class="['card--bogus']" />`, "vue")
      .some((d) => d.code === "unknown-modifier"),
  ).toBe(true);
  // Svelte class:name directive.
  expect(
    svc
      .diagnostics(`<div class="card" class:card--bogus={on} />`, "svelte")
      .some((d) => d.code === "unknown-modifier"),
  ).toBe(true);
  // A documented modifier stays clean.
  expect(
    svc
      .diagnostics(`<div class="card card--featured" />`, "html")
      .some((d) => d.code === "unknown-modifier"),
  ).toBe(false);
});

test("attribute (CUBE): a data-attribute modifier on the base element is checked", () => {
  const cubeCss = `
/**
 * @component card - A surface.
 */
.card { color: red; }
.card[data-variant="ghost"] { background: none; }
`;
  const svc = new CssDocLanguageService(
    createIndex(cubeCss, { modifierConvention: { structure: "attribute", separator: "data-" } }),
  );
  const diags = svc.diagnostics(`<div class="card" data-variant="bogus"></div>`);
  const unknown = diags.find((d) => d.code === "unknown-modifier");
  expect(unknown?.message).toContain(`[data-variant="bogus"]`);
  // A known attribute value is fine.
  expect(
    svc
      .diagnostics(`<div class="card" data-variant="ghost"></div>`)
      .some((d) => d.code === "unknown-modifier"),
  ).toBe(false);
  const jsx = `<Button className='card' data-variant = 'bogus' />`;
  const singleQuoted = svc.diagnostics(jsx).find((d) => d.code === "unknown-modifier");
  expect(singleQuoted?.message).toContain(`[data-variant="bogus"]`);
  expect(singleQuoted?.range.start.character).toBe(jsx.indexOf("data-variant"));
  expect(singleQuoted?.range.end.character).toBe(jsx.indexOf(" />"));
  const longAttribute = `<div class="card" ${"a".repeat(100_000)} data-variant = 'bogus' />`;
  const start = performance.now();
  const longUsage = svc.diagnostics(longAttribute).find((d) => d.code === "unknown-modifier");
  expect(longUsage?.range.start.character).toBe(longAttribute.indexOf("data-variant"));
  expect(longUsage?.range.end.character).toBe(longAttribute.indexOf(" />"));
  expect(performance.now() - start).toBeLessThan(1000);
});

test("multi-config: each scope checks consumer usage against its own convention", () => {
  // Two packages with different conventions (BEM and rscss).
  const bem = createIndex(`/**\n * @component card - s\n */\n.card {}\n.card--featured {}`);
  const rscss = createIndex(`/**\n * @component tag - s\n */\n.tag {}\n.tag.-color-red {}`, {
    modifierConvention: "rscss",
  });
  const svc = new CssDocLanguageService(createIndex(""));
  svc.setScopes([
    { dir: "/repo/a", index: bem, severities: DEFAULT_RULE_SEVERITIES, naming: {} },
    { dir: "/repo/b", index: rscss, severities: DEFAULT_RULE_SEVERITIES, naming: {} },
  ]);
  // BEM component → BEM convention flags `card--bogus`.
  const a = svc.diagnostics(`<div class="card card--bogus"></div>`, "html");
  expect(a.some((d) => d.code === "unknown-modifier" && d.message.includes(".card--bogus"))).toBe(
    true,
  );
  // rscss component → rscss convention flags `-color-bad`; the BEM scope doesn't own `tag`, so it
  // contributes nothing (no cross-convention false positives).
  const b = svc.diagnostics(`<div class="tag -color-bad"></div>`, "html");
  expect(b.some((d) => d.code === "unknown-modifier" && d.message.includes(".-color-bad"))).toBe(
    true,
  );
  expect(b.filter((d) => d.code === "unknown-modifier")).toHaveLength(1);
});

test("diagnostics lint the embedded CSS in a Vue <style> block, at absolute lines", () => {
  const vue = `<template><button class="btn" /></template>
<style>
/**
 * @component btn
 */
.btn { color: red; }
</style>`;
  const service = new CssDocLanguageService(createIndex(""));
  service.setRuleSeverities(summaryWarnSeverities);
  const diags = service.diagnostics(vue, "vue", "Button.vue");
  const summary = diags.find((d) => d.code === "missing-summary");
  expect(summary).toBeDefined();
  expect(summary?.range.start.line).toBeGreaterThan(1); // inside the <style> block, not line 0
});

test("Markdown diagnostics ignore comment-like globs in prose and non-CSS fences", () => {
  const md = `# Tooling notes

- Test files (\`__tests__/**\`) are excluded.

\`\`\`typescript
export default {
  lint: { "**/*.md": "markdownlint" },
};
\`\`\`

Exports may use \`/** @public */\` annotations.
`;
  const service = new CssDocLanguageService(createIndex(""));
  expect(() => service.diagnostics(md, "markdown", "gotchas.md")).not.toThrow();
  expect(service.diagnostics(md, "markdown", "gotchas.md")).toEqual([]);
});

test("diagnostics see a doc comment authored above a styled-component const (via projection)", () => {
  const ts = `import styled from "styled-components";
/**
 * @component button
 */
const Button = styled.button\`
  color: red;
\`;`;
  const service = new CssDocLanguageService(createIndex(""));
  service.setRuleSeverities(summaryWarnSeverities);
  const diags = service.diagnostics(ts, "typescript", "Button.ts");
  // stylelint can't see this comment; the LSP can, because the projection keeps it in place.
  expect(diags.some((d) => d.code === "missing-summary")).toBe(true);
});

test("structure diagnostics resolve a cross-file sibling and restore masked ${…} for display", () => {
  // The workspace scope knows the `close-button` sibling (any prefix — here `vendor-`).
  const svc = new CssDocLanguageService(
    createIndex(
      "/**\n * @component close-button - A dismiss control.\n */\n.vendor-close-button {}",
      { modifierConvention: "rscss" },
    ),
  );
  // alert.ts: the doc comment (and its `@structure`) lives inside the `css` template, so `${p}` is a
  // real interpolation that projects to the masked filler.
  const ts = [
    "export const alert = css`",
    "/**",
    " * @component alert - An alert.",
    " * @structure",
    " * .${p}alert {",
    " *   .${p}close-button {}",
    " *   .${p}bogus {}",
    " * }",
    " */",
    ".${p}alert {}",
    "`;",
  ].join("\n");
  const structure = svc
    .diagnostics(ts, "typescript", "alert.ts")
    .filter((d) => d.code === "structure-unknown-selector");
  // `.${p}close-button` resolves to the sibling; only `.${p}bogus` is unknown.
  expect(structure).toHaveLength(1);
  // Its message shows the source interpolation, not the masked projection (`.aaaabogus`).
  expect(structure[0].message).toContain(".${p}bogus");
  expect(structure[0].message).not.toContain("aaaa");
});

test("embedded hover restores ${…} and renders the full card even with an empty sectionOrder", () => {
  const svc = new CssDocLanguageService(createIndex(""));
  svc.setHoverDetail("full", {}, []); // the client's default empty order must not blank the card
  const ts = [
    "export const alert = css`",
    "/**",
    " * @component alert - An alert.",
    " * @modifier -color-info — Informational (default).",
    " */",
    ".${p}alert {}",
    ".${p}alert.-color-info {}",
    "`;",
  ].join("\n");
  const off = ts.indexOf("\n.${p}alert {") + 4; // inside the class of the rule declaration
  const before = ts.slice(0, off);
  const position = {
    line: before.split("\n").length - 1,
    character: off - (before.lastIndexOf("\n") + 1),
  };
  const contents = svc.hover(ts, position, "alert.ts", "typescript")?.contents ?? "";
  expect(contents).toContain(".${p}alert"); // interpolation restored, not the masked `.aaaaalert`
  expect(contents).not.toContain("aaaa");
  expect(contents).toContain("Modifiers"); // the full card, not just the one-line header
});

test("embedded hover renders an escaped fenced @example: real fence, prose, unmasked ${…}", () => {
  const bt = "`";
  const f = "\\" + bt + "\\" + bt + "\\" + bt; // an escaped ``` fence, as authored in a css template
  const ts = [
    "export const alert = css" + bt,
    "/**",
    " * @component alert - An alert.",
    " * @example -",
    " * Prose before.",
    " * " + f + "html",
    ' * <div class="${p}alert"></div>',
    " * " + f,
    " */",
    ".${p}alert {}",
    bt + ";",
  ].join("\n");
  const off = ts.indexOf("\n.${p}alert {") + 4;
  const before = ts.slice(0, off);
  const position = {
    line: before.split("\n").length - 1,
    character: off - (before.lastIndexOf("\n") + 1),
  };
  const contents =
    new CssDocLanguageService(createIndex("")).hover(ts, position, "alert.ts", "typescript")
      ?.contents ?? "";
  expect(contents).toContain("Prose before.");
  expect(
    contents.split("\n").some((line) => line.startsWith("```") && line.slice(3).trim() === "html"),
  ).toBe(true);
  expect(contents).not.toContain("\\`");
  expect(contents).toContain('<div class="${p}alert">'); // interpolation restored, fence preserved
});

test("embedded hover: var() chain resolves, [class*] shows the family, a sibling shows its card", () => {
  // Project index (the generated sheet): the token chain, alert (with a `-icon-*` family), close-button.
  const project = createIndex(
    [
      '@property --info-border { syntax: "<color>"; inherits: false; initial-value: var(--stroke-info); }',
      ":root { --stroke-info: #0770a3; }",
      "/**\n * @component alert - An alert.\n * @modifier -icon-* — Swap the glyph.\n */",
      ".vendor-alert {}",
      ".vendor-alert[class*='-icon-'] {}",
      "/**\n * @component close-button - A dismiss control.\n */",
      ".vendor-close-button {}",
    ].join("\n"),
    { modifierConvention: "rscss" },
  );
  const svc = new CssDocLanguageService(project);
  svc.setHoverDetail("full", {}, []);

  const bt = "`";
  const ts = [
    "export const alert = css" + bt,
    "/**\n * @component alert - An alert.\n * @modifier -icon-* — Swap the glyph.\n */",
    ".${p}alert {}",
    ".${p}alert.-color-info { border-color: var(--info-border); }",
    '.${p}alert[class*="-icon-"] { color: red; }',
    ".${p}alert > .${p}close-button {}",
    bt + ";",
  ].join("\n");
  const hoverAt = (needle: string, delta: number) => {
    const off = ts.indexOf(needle) + delta;
    const before = ts.slice(0, off);
    return svc.hover(
      ts,
      {
        line: before.split("\n").length - 1,
        character: off - (before.lastIndexOf("\n") + 1),
      },
      "alert.ts",
      "typescript",
    )?.contents;
  };

  // ① var() chain resolved to the terminal literal.
  const varHover = hoverAt("var(--info-border)", 6) ?? "";
  expect(varHover).toContain("Resolves to: `#0770a3`");

  // ② the `[class*="-icon-"]` attribute selector resolves to the `-icon-*` family modifier.
  const attrHover = hoverAt('[class*="-icon-"]', 3) ?? "";
  expect(attrHover).toContain("Swap the glyph");

  // ③ a sibling component reference shows that component's own card.
  const sibHover = hoverAt("> .${p}close-button", 5) ?? "";
  expect(sibHover).toContain("A dismiss control.");
  expect(sibHover).toContain("close-button");
});

test("class attribute hover resolves a renamed modifier by its selector", () => {
  const css = `/** @component button - Button.
 * @modifier .button--busy {@as loading} - Busy.
 */
.button {}
.button--busy {}
.button[class*="button--busy"] {}`;
  const service = new CssDocLanguageService(createIndex(css));
  const offset = css.indexOf("[class*=") + 3;
  const before = css.slice(0, offset);
  const hover = service.hover(
    css,
    {
      line: before.split("\n").length - 1,
      character: offset - (before.lastIndexOf("\n") + 1),
    },
    "button.css",
    "css",
  );
  expect(hover?.contents).toContain("Busy.");
});

test("diagnostics parse a .scss document through the SCSS dialect", () => {
  const scss = `$brand: #06c;
// a scss line comment
/**
 * @component card
 */
.card { color: $brand; }`;
  const service = new CssDocLanguageService(createIndex(""));
  service.setRuleSeverities(summaryWarnSeverities);
  const diags = service.diagnostics(scss, "scss", "card.scss");
  // Parses past $vars and // without throwing; card has no summary.
  expect(diags.some((d) => d.code === "missing-summary")).toBe(true);
});

test("css diagnostics honor the configured name case", () => {
  const svc = new CssDocLanguageService(createIndex(`/**\n * @component card - s\n */\n.card {}`));
  svc.setNaming({ component: "pascalCase" });
  const diags = svc.diagnostics(`/**\n * @component card - s\n */\n.card { color: red; }`, "css");
  expect(diags.some((d) => d.code === "component-name-case")).toBe(true);
});

test("a component defined in the document's own <style> is available to its markup", () => {
  const svc = new CssDocLanguageService(createIndex("")); // empty workspace index
  const src = `<style>
/**
 * @component note - A note.
 * @modifier note--info — Info.
 */
.note {}
.note--info {}
</style>
<p class="note note--bogus">x</p>`;
  // Usage checking: an undocumented modifier of the in-file component is flagged…
  expect(
    svc.diagnostics(src, "html").find((d) => d.code === "unknown-modifier")?.message,
  ).toContain(".note--bogus");
  // …while a documented one stays clean.
  const clean = src.replace("note--bogus", "note--info");
  expect(svc.diagnostics(clean, "html").some((d) => d.code === "unknown-modifier")).toBe(false);
  // Hover also resolves the in-file component (path drives host detection).
  const at = clean.indexOf("note--info", clean.indexOf('class="note'));
  const position = {
    line: clean.slice(0, at).split("\n").length - 1,
    character: at - clean.lastIndexOf("\n", at) - 1,
  };
  expect(svc.hover(clean, position, "note.html")?.contents).toContain("note");
});

test("typescript config command globs do not throw in diagnostics, hover, or definition", () => {
  const svc = new CssDocLanguageService(createIndex(""));
  const ts = `import { defineConfig } from "vite-plus";

export default defineConfig({
  run: {
    tasks: {
      // CSS/cssdoc linting depends on generated records.
      "lint:css": {
        command:
          'vp exec stylelint "renderers/web-components/src/**/*.css" "formats/components/src/{components,utilities}/*.css" "formats/components/generated/*.css"',
      },
      "lint:js": {
        command:
          'vp exec eslint "formats/components/src/{components,utilities}/*.css" "formats/components/generated/*.css" "renderers/web-components/src/**/*.css"',
      },
    },
  },
});`;

  const at = ts.indexOf("components,utilities");
  const before = ts.slice(0, at);
  const pos = {
    line: before.split("\n").length - 1,
    character: at - (before.lastIndexOf("\n") + 1),
  };

  expect(() => svc.diagnostics(ts, "typescript", "vite.config.ts")).not.toThrow();
  expect(() => svc.hover(ts, pos, "vite.config.ts", "typescript")).not.toThrow();
  expect(() => svc.definition(ts, pos, "vite.config.ts", "typescript")).not.toThrow();
});

test("authoring hover: hovering a selector or property in the CSS source resolves its card", () => {
  const css = `/**
 * @component button - The primary action control.
 * @modifier button--danger — A destructive action.
 * @property --button-radius — The corner radius.
 */
.button {
  border-radius: var(--button-radius);
}
.button--danger {
  color: red;
}
@property --button-radius { syntax: "<length>"; inherits: false; initial-value: 4px; }`;
  const svc = new CssDocLanguageService(createIndex("")); // empty workspace; resolves against the file
  const pos = (needle: string, extra = 1) => {
    const i = css.indexOf(needle) + extra;
    return {
      line: css.slice(0, i).split("\n").length - 1,
      character: i - css.lastIndexOf("\n", i) - 1,
    };
  };
  // The base selector's rule → the component card.
  expect(svc.hover(css, pos(".button {"), "components.css", "css")?.contents).toContain(
    "The primary action control.",
  );
  // A modifier selector → its modifier docs.
  expect(svc.hover(css, pos(".button--danger {"), "components.css", "css")?.contents).toContain(
    "A destructive action.",
  );
  // A custom property in a declaration → its property docs.
  expect(
    svc.hover(css, pos("var(--button-radius", 6), "components.css", "css")?.contents,
  ).toContain("The corner radius.");
});

test("doc-tag completion: `@` inside a /** */ comment in a stylesheet suggests cssdoc tags", () => {
  const svc = new CssDocLanguageService(createIndex(""));
  const completions = svc.completions(
    "/**\n * @",
    { line: 1, character: 4 },
    "components.css",
    "css",
  );
  const labels = completions.map((c) => c.label);
  expect(labels).toEqual(expect.arrayContaining(["@component", "@modifier", "@part", "@remarks"]));
  // Each suggestion carries a description of the tag's purpose alongside its kind.
  const remarks = completions.find((c) => c.label === "@remarks");
  expect(remarks?.kind).toBe(14);
  expect(remarks?.detail).toBe("block tag");
  expect(remarks?.documentation).toBe("Repeatable extended prose beyond the record summary.");
  // Not offered outside a doc comment, or in a non-stylesheet document.
  expect(svc.completions("@", { line: 0, character: 1 }, "a.css", "css")).toEqual([]);
  expect(svc.completions("/**\n * @", { line: 1, character: 4 }, "a.ts", "typescript")).toEqual([]);
});

test("doc-tag completion replaces the complete tag without duplicating @", () => {
  const svc = new CssDocLanguageService(createIndex(""));
  for (const [text, position, end] of [
    ["/**\n * @\n */", { line: 1, character: 4 }, 4],
    ["/**\n * @pa\n */", { line: 1, character: 6 }, 6],
    ["/**\n * @pold\n */", { line: 1, character: 5 }, 8],
    ["/**\r\n * 😀 @pa\r\n */", { line: 1, character: 9 }, 9],
  ] as const) {
    const part = svc.completions(text, position, "a.css", "css").find((c) => c.label === "@part");
    const start = text.split("\n")[position.line].indexOf("@");
    expect(part?.textEdit).toEqual({
      range: {
        start: { line: position.line, character: start },
        end: { ...position, character: end },
      },
      newText: "@part",
    });
  }
});

test("directive tag completion suggests applicable tags and replaces the full partial name", () => {
  const svc = new CssDocLanguageService(createIndex(""));
  const text = "/* cssdoc-disable undocumented-surface(@modold) */";
  const cursor = text.indexOf("old");
  const completions = svc.completions(text, { line: 0, character: cursor }, "a.css", "css");
  expect(completions.map(({ label }) => label)).toContain("@modifier");
  expect(completions.map(({ label }) => label)).not.toContain("@summary");
  expect(completions.find(({ label }) => label === "@modifier")?.textEdit).toEqual({
    range: {
      start: { line: 0, character: text.indexOf("@mod") },
      end: { line: 0, character: text.indexOf(")") },
    },
    newText: "@modifier",
  });
});

test("directive tag completion works in embedded CSS and ignores host strings", () => {
  const svc = new CssDocLanguageService(createIndex(""));
  const text = "<style>/* cssdoc-disable empty-prose(@rem) */</style><p>empty-prose(@rem</p>";
  const offset = text.indexOf("@rem") + "@rem".length;
  expect(
    svc.completions(text, { line: 0, character: offset }, "a.html", "html").map((c) => c.label),
  ).toContain("@remarks");
  const outside = text.lastIndexOf("@rem") + "@rem".length;
  expect(svc.completions(text, { line: 0, character: outside }, "a.html", "html")).toEqual([]);
});

test("release-stage completion suggests configured values and replaces a partial value", () => {
  const configuration = new CssDocConfiguration();
  configuration.addReleaseStages(["preview"]);
  configuration.removeReleaseStages(["experimental"]);
  const service = new CssDocLanguageService(createIndex("", { configuration }));
  service.setScopes([
    {
      dir: "",
      index: createIndex("", { configuration }),
      configuration,
      severities: DEFAULT_RULE_SEVERITIES,
      naming: {},
      ruleOptions: undefined,
    },
  ]);
  const stageText = "/**\n * @stage pre\n */";
  const stagePosition = { line: 1, character: 13 };
  const completions = service.completions(stageText, stagePosition, "components.css", "css");

  expect(completions.map((item) => item.label)).toEqual(["alpha", "beta", "stable", "preview"]);
  expect(completions.find((item) => item.label === "preview")?.textEdit).toEqual({
    range: {
      start: { line: 1, character: 10 },
      end: stagePosition,
    },
    newText: "preview",
  });
});

test("hover works inside clsx() and inside embedded CSS (css`` template, Markdown fence)", () => {
  const pos = (text: string, needle: string) => {
    const i = text.indexOf(needle) + 1;
    return {
      line: text.slice(0, i).split("\n").length - 1,
      character: i - text.lastIndexOf("\n", i) - 1,
    };
  };
  // 1) A class inside clsx(...) — a usage hover, not a class="" attribute.
  const svc = new CssDocLanguageService(createIndex(BEM_CSS)); // documents `card`
  const jsx = `<div className={clsx("card", "card--featured")} />`;
  expect(svc.hover(jsx, pos(jsx, '"card"'), "App.jsx", "javascriptreact")?.contents).toContain(
    "A surface.",
  );

  // 2) A selector authored inside a css`` template (empty workspace — resolves against the file).
  const empty = new CssDocLanguageService(createIndex(""));
  const ts = [
    "const css = String.raw;",
    "export const s = css`",
    "/**",
    " * @component badge - A label.",
    " */",
    ".badge {}",
    "`;",
  ].join("\n");
  expect(empty.hover(ts, pos(ts, ".badge"), "styles.ts", "typescript")?.contents).toContain(
    "A label.",
  );

  // 3) A selector authored inside a Markdown ```css fence.
  const md = [
    "# Doc",
    "",
    "```css",
    "/**",
    " * @component alert - A banner.",
    " */",
    ".alert {}",
    "```",
  ].join("\n");
  expect(empty.hover(md, pos(md, ".alert"), "styleguide.md", "markdown")?.contents).toContain(
    "A banner.",
  );
});

test("definition works inside clsx() and inside embedded CSS", () => {
  const pos = (text: string, needle: string) => {
    const i = text.indexOf(needle) + 1;
    return {
      line: text.slice(0, i).split("\n").length - 1,
      character: i - text.lastIndexOf("\n", i) - 1,
    };
  };
  // clsx usage → jumps to the workspace rule.
  const svc = new CssDocLanguageService(createIndex(BEM_CSS, { file: "components.css" }));
  const jsx = `<div className={clsx("card", "card--featured")} />`;
  const d = svc.definition(jsx, pos(jsx, '"card--featured"'), "App.jsx", "javascriptreact");
  expect(d?.uri).toBe("components.css");

  // A selector authored in a css`` template → jumps within the file.
  const empty = new CssDocLanguageService(createIndex(""));
  const ts = [
    "const css = String.raw;",
    "export const s = css`",
    "/**",
    " * @component badge - A label.",
    " */",
    ".badge {}",
    ".badge--big {}",
    "`;",
  ].join("\n");
  const d2 = empty.definition(ts, pos(ts, ".badge--big {"), "styles.ts", "typescript");
  expect(d2?.uri).toBe("styles.ts");
  expect(d2?.range.start.line).toBe(6); // the .badge--big rule
});

test("completions round out: doc-tags in embedded CSS, and class modifiers in clsx()", () => {
  const empty = new CssDocLanguageService(createIndex(""));
  const svc = new CssDocLanguageService(createIndex(BEM_CSS)); // documents card + card--featured

  // Position of the char just after `needle`, correct even when that lands at a line boundary.
  const posAfter = (text: string, needle: string) => {
    const at = text.indexOf(needle) + needle.length;
    return {
      line: text.slice(0, at).split("\n").length - 1,
      character: at - text.lastIndexOf("\n", at - 1) - 1,
    };
  };

  // 1) `@` inside a css`` template's doc comment suggests cssdoc tags…
  const ts = [
    "const css = String.raw;",
    "export const s = css`",
    "/**",
    " * @",
    " */",
    ".x {}",
    "`;",
  ].join("\n");
  expect(
    empty.completions(ts, posAfter(ts, " * @"), "styles.ts", "typescript").map((c) => c.label),
  ).toEqual(expect.arrayContaining(["@component", "@modifier"]));
  // …but NOT in a plain JSDoc that isn't inside any CSS region.
  const jsdoc = ["/**", " * @", " */", "function f() {}"].join("\n");
  expect(empty.completions(jsdoc, posAfter(jsdoc, " * @"), "a.ts", "typescript")).toEqual([]);

  // 2) A partial modifier inside clsx() offers the base component's modifiers.
  const jsx = `<div className={clsx("card", "card--")} />`;
  const ci = jsx.indexOf('"card--"') + 6; // inside "card--"
  const labels = svc
    .completions(jsx, { line: 0, character: ci }, "App.jsx", "javascriptreact")
    .map((c) => c.label);
  expect(labels).toContain("card--featured");
});

test("a scope's providers let a consumer stylesheet compose an upstream component (lint + hover)", () => {
  // The upstream provider (vendor) documents a `widget`; the consumer scope carries it as a sibling.
  const providerEntries = parseCssDocs(
    "/**\n * @component widget - A vendor widget.\n */\n.widget {}",
    { modifierConvention: "rscss" },
  );
  const demo = [
    "/**",
    " * @component panel - A panel.",
    " * @structure",
    " * .panel { .widget {} }",
    " */",
    ".panel {}",
    ".panel .widget { color: red; }",
  ].join("\n");
  const own = createIndex(demo, { file: "demo.css" });
  const svc = new CssDocLanguageService(createIndex(""));
  svc.setScopes([
    {
      dir: "",
      index: own,
      siblingIndex: indexFromEntries([...own.entries, ...providerEntries]),
      severities: DEFAULT_RULE_SEVERITIES,
      naming: {},
    },
  ]);

  // Lint: the composed vendor `.widget` is recognized, not a false structure-unknown-selector.
  const diags = svc.diagnostics(demo, "css", "demo.css");
  expect(diags.some((d) => d.code === "structure-unknown-selector")).toBe(false);

  // Hover: hovering the vendor `.widget` inside demo.css resolves to the vendor component's card.
  const off = demo.indexOf(".widget { color") + 2;
  const before = demo.slice(0, off);
  const contents =
    svc.hover(
      demo,
      {
        line: before.split("\n").length - 1,
        character: off - (before.lastIndexOf("\n") + 1),
      },
      "demo.css",
      "css",
    )?.contents ?? "";
  expect(contents).toContain("A vendor widget.");
});

test("a scope's providers resolve @global modifiers in classUsage diagnostics (not just structure/hover)", () => {
  // The upstream provider documents a `@global` spacing utility,
  // never authored anywhere in the consumer's own scope.
  const providerEntries = parseCssDocs(
    "/**\n * @utility spacing\n * @global\n * @modifier --p-lg — Large padding.\n */\n.spacing {}\n.spacing.--p-lg {}",
    { modifierConvention: "rscss" },
  );
  const own = createIndex("/**\n * @component card - A card.\n */\n.card {}", {
    file: "demo.css",
    modifierConvention: "rscss",
  });
  const svc = new CssDocLanguageService(createIndex(""));
  svc.setScopes([
    {
      dir: "",
      index: own,
      siblingIndex: indexFromEntries(
        [...own.entries, ...providerEntries],
        undefined,
        undefined,
        own.matcher,
      ),
      severities: DEFAULT_RULE_SEVERITIES,
      naming: {},
    },
  ]);

  // The `@global` provider modifier chained onto this scope's own component is NOT flagged unknown.
  const clean = svc.diagnostics(`<div class="card --p-lg"></div>`, "html");
  expect(clean.some((d) => d.code === "unknown-modifier")).toBe(false);

  // A genuinely unknown modifier is still flagged.
  const bogus = svc.diagnostics(`<div class="card --totally-bogus"></div>`, "html");
  expect(bogus.some((d) => d.code === "unknown-modifier")).toBe(true);
});

test("rebuild: a PostCSS parse error yields a valid empty scope, not a thrown exception", () => {
  // CssDocLanguageService.setScopes mirrors what server.ts rebuild() does after the try/catch guard.
  const svc = new CssDocLanguageService(createIndex(""));
  // Provide a scope with an empty index (simulating the fallback) — service must stay functional.
  svc.setScopes([
    { dir: "", index: createIndex(""), severities: DEFAULT_RULE_SEVERITIES, naming: {} },
  ]);
  // No diagnostics on clean HTML; service did not crash.
  expect(() => svc.diagnostics("<div></div>", "html")).not.toThrow();
  expect(svc.diagnostics("<div></div>", "html")).toEqual([]);
});

test("semanticTokens: extracts doc comment tags as tokens", () => {
  const docCss = `
/**
 * @component button - A button component.
 * @deprecated Use btn-v2 instead.
 * @modifier -primary
 * @property --btn-color
 */
.button { }`;

  const svc = new CssDocLanguageService(createIndex(docCss));
  const tokens = svc.semanticTokens(docCss);

  // Should find tokens for @-tags in the doc comment
  expect(tokens.length).toBeGreaterThan(0);

  // Tokens should have required fields
  for (const token of tokens) {
    expect(token.line).toBeTypeOf("number");
    expect(token.startCharacter).toBeTypeOf("number");
    expect(token.length).toBeTypeOf("number");
    expect(token.tokenType).toBeTypeOf("number");
    expect(token.tokenModifiers).toBeTypeOf("number");
  }

  // Find a decorator token (for @-prefixed tags)
  const decoratorToken = tokens.find((t) => t.tokenType === 4); // 4 = decorator
  expect(decoratorToken).toBeDefined();
});

test("semantic tokens highlight directives in embedded CSS but not strings or host markup", () => {
  const text = [
    "<p>/* cssdoc-disable outside */</p>",
    "<style>",
    '.x { content: "/* cssdoc-disable fake */"; }',
    "/* cssdoc-disable-line missing-summary - reason */",
    "</style>",
  ].join("\r\n");
  const lines = text.split("\r\n");
  const svc = new CssDocLanguageService(createIndex(""));
  const tokens = svc.semanticTokens(text, "/example.html");
  expect(
    tokens.map((token) =>
      lines[token.line].slice(token.startCharacter, token.startCharacter + token.length),
    ),
  ).toEqual(["cssdoc-disable-line", "missing-summary"]);
});

test("semantic tokens separate directive rules and scoped tags across lines", () => {
  const text = "/* cssdoc-disable undocumented-surface(@modifier,\n part) - generated */";
  const lines = text.split("\n");
  const svc = new CssDocLanguageService(createIndex(""));
  const tokens = svc.semanticTokens(text);
  expect(
    tokens.map((token) => ({
      text: lines[token.line].slice(token.startCharacter, token.startCharacter + token.length),
      type: token.tokenType,
    })),
  ).toEqual([
    { text: "cssdoc-disable", type: 0 },
    { text: "undocumented-surface", type: 1 },
    { text: "@modifier", type: 4 },
    { text: "part", type: 4 },
  ]);
});

test("semantic tokens never cross lines for malformed directive scopes", () => {
  const text = "/* cssdoc-disable empty-prose(summary\nremarks) */";
  const lines = text.split("\n");
  const svc = new CssDocLanguageService(createIndex(""));
  for (const token of svc.semanticTokens(text)) {
    expect(token.startCharacter + token.length).toBeLessThanOrEqual(lines[token.line].length);
  }
});

test("semantic tokens include structure selectors and nested CSS at-rules", () => {
  const text = "/** @structure\n * @scope (.card) {\n * .card { .label {} }\n * }\n */";
  const lines = text.split("\n");
  const svc = new CssDocLanguageService(createIndex(""));
  const tokens = svc.semanticTokens(text);
  const values = tokens.map((token) =>
    lines[token.line].slice(token.startCharacter, token.startCharacter + token.length),
  );
  expect(values).toContain("@scope");
  expect(values).toContain(".label");
  expect(values).toContain("{");
});

test("semantic tokens use line-relative UTF-16 positions in multiline and inline comments", () => {
  const text = `/**\n * @component button - Click me\n */\n.💫 {} /** @deprecated Old */`;
  const lines = text.split("\n");
  const svc = new CssDocLanguageService(createIndex(""));
  const tokenText = svc.semanticTokens(text).map((token) => ({
    line: token.line,
    text: lines[token.line].slice(token.startCharacter, token.startCharacter + token.length),
  }));
  expect(tokenText.map((token) => ({ line: token.line, text: token.text.trim() }))).toEqual(
    expect.arrayContaining([
      { line: 1, text: "component" },
      { line: 1, text: "button" },
      { line: 1, text: "Click me" },
      { line: 3, text: "deprecated" },
      { line: 3, text: "Old" },
    ]),
  );
});

test("semantic tokens follow configured block ownership in embedded CSS and incomplete fences", () => {
  const config = new CssDocConfiguration();
  config.addTagDefinition(new CssDocTagDefinition({ tagName: "custom", syntaxKind: "block" }));
  config.setSupportForTag(config.tryGetTagDefinition("deprecated")!, false);
  const idx = createIndex("");
  const svc = new CssDocLanguageService(idx);
  svc.setScopes([
    {
      dir: "/app",
      index: idx,
      severities: DEFAULT_RULE_SEVERITIES,
      naming: {},
      configuration: config,
    },
  ]);
  const text = [
    "<p>/** @component outside */</p>",
    "<style>😀 /**",
    " * @custom - Text",
    " * @deprecated - Disabled",
    " * @example -",
    " * ```css",
    " * @component hidden",
    " */",
    "</style>",
  ].join("\r\n");
  const lines = text.split("\r\n");
  const tags = svc
    .semanticTokens(text, "/app/example.html")
    .filter((token) => token.tokenType === 4)
    .map((token) =>
      lines[token.line].slice(token.startCharacter, token.startCharacter + token.length),
    );
  expect(tags).toEqual(["custom", "example"]);
  const incomplete = "/** @component button\n * @example -\n * ```\n * @remarks hidden";
  expect(svc.semanticTokens(incomplete).filter((token) => token.tokenType === 4)).toHaveLength(2);
});

test("semantic tokens highlight inline tags without overlaps or Markdown code", () => {
  const text = [
    "/**",
    " * @remarks - 😀 {@link button | Action} `{@link hidden}` \\{@link escaped}",
    " *",
    " *     {@link indented}",
    " */",
  ].join("\r\n");
  const lines = text.split("\r\n");
  const svc = new CssDocLanguageService(createIndex(""));
  const tokens = svc
    .semanticTokens(text)
    .toSorted((a, b) => a.line - b.line || a.startCharacter - b.startCharacter);
  expect(
    tokens
      .filter((token) => token.tokenType === 4)
      .map((token) =>
        lines[token.line].slice(token.startCharacter, token.startCharacter + token.length),
      ),
  ).toEqual(["remarks", "link"]);
  expect(
    tokens.map((token) =>
      lines[token.line].slice(token.startCharacter, token.startCharacter + token.length),
    ),
  ).toContain("button | Action");
  expect(
    tokens.every(
      (token, i) =>
        i === 0 ||
        tokens[i - 1].line !== token.line ||
        tokens[i - 1].startCharacter + tokens[i - 1].length <= token.startCharacter,
    ),
  ).toBe(true);
});

test("semantic tokens include shared header arguments and dividers without overlaps", () => {
  const text = "/** @component 😀button {@private} - Internal. */";
  const svc = new CssDocLanguageService(createIndex(""));
  const tokens = svc.semanticTokens(text).toSorted((a, b) => a.startCharacter - b.startCharacter);
  expect(
    tokens.map((token) => text.slice(token.startCharacter, token.startCharacter + token.length)),
  ).toContain("😀button");
  expect(
    tokens.map((token) => text.slice(token.startCharacter, token.startCharacter + token.length)),
  ).toContain("-");
  expect(
    tokens.map((token) => text.slice(token.startCharacter, token.startCharacter + token.length)),
  ).toContain("private");
  expect(
    tokens.every(
      (token, i) =>
        i === 0 || tokens[i - 1].startCharacter + tokens[i - 1].length <= token.startCharacter,
    ),
  ).toBe(true);
});

test("semantic tokens expose shared Markdown spans without overlapping inline tags", () => {
  const text = "/** @remarks - **bold {@link button}** */";
  const svc = new CssDocLanguageService(createIndex(""));
  const tokens = svc.semanticTokens(text).toSorted((a, b) => a.startCharacter - b.startCharacter);
  expect(
    tokens.some(
      (token) =>
        token.tokenType === 3 &&
        text.slice(token.startCharacter, token.startCharacter + token.length).includes("bold"),
    ),
  ).toBe(true);
  expect(
    tokens.every(
      (token, i) =>
        i === 0 || tokens[i - 1].startCharacter + tokens[i - 1].length <= token.startCharacter,
    ),
  ).toBe(true);
});

test("inlayHints: shows custom property metadata", () => {
  const docCss = `
/**
 * @component button
 * @property --btn-color The button background color.
 * @property --btn-size
 */
.button {
  background: var(--btn-color, blue);
  font-size: var(--btn-size, 16px);
}`;

  const svc = new CssDocLanguageService(createIndex(docCss));
  const hints = svc.inlayHints(docCss);

  // Should find hints for custom property usages
  expect(hints.length).toBeGreaterThan(0);

  // Property hints should have type kind (1) and tooltip with metadata
  const propHints = hints.filter((h) => h.kind === 1 && h.tooltip?.includes("Property"));
  expect(propHints.length).toBeGreaterThan(0);
});

test("semanticTokens: returns empty array for CSS without doc comments", () => {
  const simpleCss = `.button { color: red; }`;
  const svc = new CssDocLanguageService(createIndex(simpleCss));
  const tokens = svc.semanticTokens(simpleCss);

  // No doc comments = no semantic tokens
  expect(tokens).toEqual([]);
});

test("inlayHints: returns empty array for CSS without custom properties", () => {
  const simpleCss = `.button { color: red; }`;
  const svc = new CssDocLanguageService(createIndex(simpleCss));
  const hints = svc.inlayHints(simpleCss);

  // No custom properties = no inlay hints
  expect(hints).toEqual([]);
});

test("inlay hints outside the workspace use the open document", () => {
  const service = new CssDocLanguageService(createIndex(""));
  service.setScopes([
    {
      dir: "/app",
      workspaceRoot: "/app",
      index: createIndex(""),
      severities: DEFAULT_RULE_SEVERITIES,
      naming: {},
    },
  ]);
  const css =
    "/** @component card\n * @property --card-color - Color.\n */\n.card { color: var(--card-color); }";
  expect(service.inlayHints(css, "/other/card.css")).not.toHaveLength(0);
});
