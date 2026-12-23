import { CssDocConfiguration } from "@cssdoc/core";
import { createIndex } from "@cssdoc/index";
import { expect, test } from "vite-plus/test";

import { PRIVATE_EXAMPLE_CSS } from "../../../fixtures/tests/render-fixtures.ts";
import {
  completeClasses,
  completeCustomProperties,
  completeFunctions,
  hoverForClass,
  hoverForCustomProperty,
  hoverForFunction,
} from "../src/index.ts";

function renderRecordHover(
  css: string,
  name: string,
  format?: Parameters<typeof hoverForClass>[7],
) {
  const index = createIndex(css);
  return (
    hoverForClass(name, name, index, "full", undefined, undefined, undefined, format)?.contents ??
    ""
  );
}

function expectRecordHoverContent(
  css: string,
  name: string,
  visible: string[],
  hidden: string[],
): void {
  const hover = renderRecordHover(css, name);

  for (const text of visible) expect(hover).toContain(text);
  for (const text of hidden) expect(hover).not.toContain(text);
}

test("private examples don't appear in hover cards", () => {
  const idx = createIndex(PRIVATE_EXAMPLE_CSS);
  const hover = hoverForClass("button", "button", idx, "full")?.contents ?? "";

  expect(hover).toContain("Visible example.");
  expect(hover).not.toContain("Private example.");
});

test("hover renders selected plain remarks literally, including their line breaks", () => {
  const configuration = new CssDocConfiguration();
  configuration.setProseSettings({ mode: "plain", remarkKinds: { usage: "markdown" } });
  configuration.setRemarksSettings({ kinds: { note: { enabled: true } } });
  const idx = createIndex(
    `/** @component button
 * @remarks usage - **Same**
 * @remarks note - **Same**
 * [unsafe](javascript:alert)
 * @remarks todo - Private
 */
.button {}`,
    { configuration },
  );
  const hover = hoverForClass("button", "button", idx, "full")?.contents ?? "";

  expect(hover).toContain(
    "&#42;&#42;Same&#42;&#42;  \n&#91;unsafe&#93;&#40;javascript&#58;alert&#41;",
  );
  expect(hover).not.toContain("Private");
});

test.each(["compact", "full"] as const)(
  "record-header summaries render literally in %s hover when configured plain",
  (detail) => {
    const configuration = new CssDocConfiguration();
    configuration.setProseSettings({ mode: "plain" });
    const summaryIndex = createIndex("/** @component card - **Literal**\n */\n.card {}", {
      configuration,
    });
    const hover = hoverForClass("card", "card", summaryIndex, detail)?.contents ?? "";

    expect(hover).toContain("&#42;&#42;Literal&#42;&#42;");
    expect(hover).not.toContain("**Literal**");
  },
);

test.each(["markdown", "plain"] as const)(
  "record hover renders source-mapped links in %s prose",
  (mode) => {
    const configuration = new CssDocConfiguration();
    configuration.setProseSettings({ mode });
    const hoverIndex = createIndex(
      `/** @component card - 😀 See {@link component:other | Other}.
 * @remarks - Read {@link url("https://example.com/guide") | Guide}.
 * @example docs - Try {@link component:other | Example}.
 */
.card {}
/** @component other */ .other {}`,
      { configuration },
    );
    const hover =
      hoverForClass(
        "card",
        "card",
        hoverIndex,
        "full",
        undefined,
        undefined,
        undefined,
        "markdown",
        {
          baseHref: "/api",
          extension: ".html",
        },
      )?.contents ?? "";

    expect(hover).toContain("[Other](/api/other.html)");
    expect(hover).toContain("[Guide](https://example.com/guide)");
    expect(hover).toContain("[Example](/api/other.html)");

    const compact = hoverForClass("card", "card", hoverIndex, "compact")?.contents ?? "";

    expect(compact).toContain("[Other](/other.md)");
  },
);

test("record hover doesn't publish private reference identities", () => {
  expect.hasAssertions();

  expectRecordHoverContent(
    `/** @component card - See {@link component:secret}.
 * @remarks - Read {@link component:secret | Hidden}.
 */
.card {}
/** @component secret {@private} */ .secret {}`,
    "card",
    ["Hidden"],
    ["secret"],
  );
});

test("author record hovers label private guidance and resolve private links", () => {
  const hoverIndex =
    createIndex(`/** @component card {@private} - See {@link component:secret | Secret}.
 * @remarks {@private} - Private guidance.
 * @remarks todo - Private task.
 * @example docs {@private} - Private example.
 */
.card {}
/** @component secret {@private} */ .secret {}`);
  const references = { baseHref: "/docs", extension: ".md", view: "author" as const };
  const hover =
    hoverForClass(
      "card",
      "card",
      hoverIndex,
      "full",
      undefined,
      undefined,
      undefined,
      "markdown",
      references,
    )?.contents ?? "";

  expect(hover).toContain("Internal");
  expect(hover).toContain("[Secret](/docs/secret.md)");
  expect(hover).toContain("**Private, not published** — Private guidance.");
  expect(hover).toContain("**Private, not published** — Private task.");
  expect(hover).toContain("**Private, not published** — Private example.");

  const publicHover = hoverForClass("card", "card", hoverIndex, "full")?.contents ?? "";

  expect(publicHover).toBe("");
});

test("public record hovers omit private remarks, examples, and to-dos", () => {
  expect.hasAssertions();

  expectRecordHoverContent(
    `/** @component card - Public.
 * @remarks {@private} - Private guidance.
 * @remarks todo - Private task.
 * @example docs {@private} - Private example.
 */ .card {}`,
    "card",
    ["Public."],
    ["Private guidance", "Private task", "Private example"],
  );
});

test("record hovers retain multiple public remark kinds and render their links", () => {
  const hover = renderRecordHover(
    `/** @component card
 * @remarks - General {@link component:other}.
 * @remarks a11y - Accessibility guidance.
 * @remarks {@private} - Private guidance.
 */ .card {}
/** @component other */ .other {}`,
    "card",
    "markdown",
  );

  expect(hover).toContain("General [other](/other.md).");
  expect(hover).toContain("Accessibility guidance.");
  expect(hover).not.toContain("Private guidance.");
});

test("class completion documents project records and excludes private providers", () => {
  const projectIndex = createIndex(`/** @component card {@private} - See {@link component:secret}.
 */ .card {}
/** @component secret {@private} */ .secret {}`);
  const completions = completeClasses(undefined, projectIndex, {
    baseHref: "/docs",
    extension: ".md",
    view: "author",
  });
  const card = completions.find((item) => item.label === "card");

  expect(card?.detail).toContain("Internal");
  expect(card?.documentation).toContain("[secret](/docs/secret.md)");
  expect(card?.documentation).toContain("Private, not published");
  expect(completeClasses(undefined, projectIndex)).toEqual([]);
});

test("modifier hovers resolve private links only in the author view", () => {
  const hoverIndex = createIndex(`/** @component card
 * @modifier .card--busy - See {@link component:secret}.
 */ .card {} .card--busy {}
/** @component secret {@private} */ .secret {}`);
  const publicHover = hoverForClass("card", "card--busy", hoverIndex)?.contents ?? "";

  expect(publicHover).not.toContain("secret");
  expect(publicHover).toContain("reference");

  const authorHover =
    hoverForClass(
      "card",
      "card--busy",
      hoverIndex,
      "full",
      undefined,
      undefined,
      undefined,
      undefined,
      {
        baseHref: "/docs",
        extension: ".md",
        view: "author",
      },
    )?.contents ?? "";

  expect(authorHover).toContain("[secret](/docs/secret.md)");
});

test("modifier completions project links according to the owner's view", () => {
  const hoverIndex = createIndex(`/** @component card
 * @modifier .card--busy - See {@link component:secret}.
 */ .card {} .card--busy {}
/** @component secret {@private} */ .secret {}`);
  const publicCompletion = completeClasses("card", hoverIndex).find(
    (item) => item.label === "card--busy",
  );

  expect(publicCompletion?.documentation).toContain("reference");
  expect(publicCompletion?.documentation).not.toContain("secret");

  const authorCompletion = completeClasses("card", hoverIndex, {
    baseHref: "/docs",
    extension: ".md",
    view: "author",
  }).find((item) => item.label === "card--busy");

  expect(authorCompletion?.documentation).toContain("[secret](/docs/secret.md)");
});

test("per-record author view labels private modifier documentation", () => {
  const idx = createIndex(`/** @component card
 * @modifier .card--busy - Private guidance.
 */ .card {} .card--busy {}`);
  const prose = idx.entries[0]?.prose?.find((body) => body.text === "Private guidance.");
  if (!prose) throw new Error("Missing modifier prose");
  prose.private = true;
  const references = {
    baseHref: "/docs",
    extension: ".md",
    viewForEntry: () => "author" as const,
  };
  const hover = hoverForClass(
    "card",
    "card--busy",
    idx,
    "full",
    undefined,
    undefined,
    undefined,
    undefined,
    references,
  );
  const completion = completeClasses("card", idx, references).find(
    (item) => item.label === "card--busy",
  );

  expect(hover?.contents).toContain("Private, not published");
  expect(completion?.documentation).toContain("Private, not published");
});

test("property and function hovers apply author or public reference visibility", () => {
  const hoverIndex = createIndex(`/** @component card
 * @property --tone - See {@link component:secret}.
 * @function --scale - See {@link component:secret}.
 */ .card {}
@property --tone { syntax: "*"; inherits: true; initial-value: red; }
@function --scale() { result: red; }
/** @component secret {@private} */ .secret {}`);
  const references = { baseHref: "/docs", extension: ".md", view: "author" as const };
  for (const [publicHover, authorHover] of [
    [
      hoverForCustomProperty("--tone", hoverIndex),
      hoverForCustomProperty("--tone", hoverIndex, hoverIndex, references),
    ],
    [hoverForFunction("--scale", hoverIndex), hoverForFunction("--scale", hoverIndex, references)],
  ]) {
    expect(publicHover?.contents).toContain("reference");
    expect(publicHover?.contents).not.toContain("secret");
    expect(authorHover?.contents).toContain("[secret](/docs/secret.md)");
  }
});

test("property and function completions project their owning records", () => {
  const idx = createIndex(`/** @component card
 * @property --tone - See {@link component:secret}.
 * @function --scale - See {@link component:secret}.
 */ .card {}
@property --tone { syntax: "*"; inherits: true; initial-value: red; }
@function --scale() { result: red; }
/** @component secret {@private} */ .secret {}
/** @component hidden {@private}
 * @property --hidden - Internal.
 * @function --hidden-fn - Internal.
 */ .hidden {}
@property --hidden { syntax: "*"; inherits: true; initial-value: red; }
@function --hidden-fn() { result: red; }`);
  const references = { baseHref: "/docs", extension: ".md", view: "author" as const };
  for (const complete of [completeCustomProperties, completeFunctions]) {
    const publicItems = complete(idx);
    const authorItems = complete(idx, references);

    expect(publicItems[0]?.documentation).toContain("reference");
    expect(publicItems[0]?.documentation).not.toContain("secret");
    expect(authorItems[0]?.documentation).toContain("[secret](/docs/secret.md)");
    expect(publicItems.some((item) => item.label.startsWith("--hidden"))).toBe(false);
    expect(authorItems.some((item) => item.label.startsWith("--hidden"))).toBe(true);
  }
});

test("record hover member descriptions render links in the selected view", () => {
  const idx = createIndex(`/** @component card
 * @part .card__body - Body links to {@link component:secret}.
 * @property --tone - Tone links to {@link component:secret}.
 * @function --scale - Scale links to {@link component:secret}.
 */ .card {} .card__body {}
@property --tone { syntax: "*"; inherits: true; initial-value: red; }
@function --scale() { result: red; }
/** @component secret {@private} */ .secret {}`);
  const references = {
    baseHref: "/docs",
    extension: ".md",
    viewForEntry: () => "author" as const,
  };
  const author =
    hoverForClass(
      "card",
      "card",
      idx,
      "full",
      undefined,
      undefined,
      undefined,
      "markdown",
      references,
    )?.contents ?? "";

  expect(author).toContain("Body links to [secret](/docs/secret.md).");
  expect(author).toContain("Tone links to [secret](/docs/secret.md).");
  expect(author).toContain("Scale links to [secret](/docs/secret.md).");

  const publicHover = hoverForClass("card", "card", idx)?.contents ?? "";

  expect(publicHover).not.toContain("secret");
  expect(publicHover).toContain("reference");
});

test("filtered plain examples stay literal in hover after private examples", () => {
  const configuration = new CssDocConfiguration();
  configuration.setProseSettings({ mode: "plain" });
  const idx = createIndex(
    `/** @component button
 * @example docs {@private} - Secret.
 * @example docs - **Literal** [bad](javascript:alert)
 * @example demo - Hidden by filter.
 */
.button {}`,
    { configuration },
  );
  const hover =
    hoverForClass("button", "button", idx, "full", undefined, undefined, {
      labels: ["docs"],
      includeUnlabeled: false,
    })?.contents ?? "";

  expect(hover).toContain(
    "&#42;&#42;Literal&#42;&#42; &#91;bad&#93;&#40;javascript&#58;alert&#41;",
  );
  expect(hover).not.toContain("Secret");
  expect(hover).not.toContain("Hidden by filter");
  expect(hover).not.toContain("```");
});

test("hover respects Markdown example prose and escaped openers", () => {
  const idx = createIndex(`/** @component button
 * @remarks - ${String.raw`\{@link literal}`}
 * @example docs - **Prose** ${String.raw`\{@link literal}`}
 */
.button {}`);
  const hover = hoverForClass("button", "button", idx, "full")?.contents ?? "";

  expect(hover).toContain("&#123;@link literal}");
  expect(hover).toContain("**Prose** &#123;@link literal}");
  expect(hover).not.toContain("```css\n**Prose**");
});

test("hover removes unsafe Markdown destinations without altering code", () => {
  expect.hasAssertions();

  expectRecordHoverContent(
    `/** @component button
 * @remarks - [bad](javascript:alert) [good](https://example.test)
 * @example docs - \`[code](javascript:alert)\`
 */
.button {}`,
    "button",
    ["bad [good](https://example.test)", "`[code](javascript:alert)`"],
    ["[bad](javascript:"],
  );
});
