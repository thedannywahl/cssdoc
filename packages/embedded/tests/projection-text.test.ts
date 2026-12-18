import { expect, test } from "vite-plus/test";

import { parseCssDocsFromSource, projectCss, projectCssWithInterpolations } from "../src/index.ts";

test("parses escaped whitespace in JavaScript CSS templates without shifting source positions", () => {
  const source = [
    "const colorDoc = css`/**",
    " * @utility color",
    " * @selector .--text-danger",
    " * @global",
    " * @summary Semantic colour utilities: \\`.--text-<name>\\`.",
    " * @modifier --text-danger — Applies the semantic danger text colour.",
    ' * @example <p class="--text-danger">Something went wrong.</p>',
    " */\\n`;",
    "const next = css`/** @component next */\\n.next { color: red; }\\n`;",
  ].join("\n");
  const projection = projectCss(source, { host: "js" });
  const entries = parseCssDocsFromSource(source, { host: "js" });

  expect(projection).toHaveLength(source.length);
  expect(projection.split("\n")).toHaveLength(source.split("\n").length);
  expect(entries.map((entry) => entry.name)).toEqual(["color", "next"]);
  expect(entries[1].source?.line).toBe(9);
  expect(entries[0].className).toBe(".--text-danger");
});

test("projects only unescaped JavaScript whitespace outside CSS strings and comments", () => {
  const source = 'const styles = css`/* keep \\n */\\n.card\\t{\\rcontent: "\\n";\\f}`;';
  const projection = projectCss(source, { host: "js" });

  expect(projection).toContain(String.raw`/* keep \n */  .card  {  content: "\n";  }`);
  expect(projectCss("const x = css`.\\\\name {}`;", { host: "js" })).toContain(
    String.raw`.\\name {}`,
  );
  expect(projectCss(String.raw`<style>.card\n{}</style>`, { host: "html" })).toContain(
    String.raw`.card\n{}`,
  );
});

test("recognizes standalone interpolations between escaped template newlines", () => {
  const source = "const styles = css`/** @component card */\\n${shared}\\n.card {}`;";

  expect(projectCssWithInterpolations(source, { host: "js" }).interpolations[0].kind).toBe(
    "statement",
  );
  expect(parseCssDocsFromSource(source, { host: "js" })[0].className).toBe(".card");
});

test("resumes whitespace projection after quoted content and comments", () => {
  const source = "const styles = css`" + String.raw`/* " */\n.x{content:"\"\\n";}\n.y{}` + "`;";
  const projection = projectCss(source, { host: "js" });

  expect(projection).toContain(String.raw`/* " */  .x{content:"\"\\n";}  .y{}`);
  expect(projection).toHaveLength(source.length);
});
