import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

import { CssDocConfiguration, parseDocComment as parseFullDocComment } from "@cssdoc/core";
import { parseDocComment } from "@cssdoc/core/lite";
import { parseCssDocs } from "@cssdoc/cssdoc";
import { parseCssDocsFromSource } from "@cssdoc/embedded";
import { createBabelEmbeddedOptions } from "@cssdoc/embedded-estree/babel";
import { createNodeEmbeddedOptionsLoader } from "@cssdoc/embedded-estree/node";
import { createOxcEmbeddedOptions } from "@cssdoc/embedded-estree/oxc";

const css = readFileSync(new URL("./button.css", import.meta.url), "utf8");
const [button] = parseCssDocs(css);

assert.equal(button.name, "button");
assert.equal(button.className, ".button");
assert.equal(button.summary, "Triggers an action.");
assert.deepEqual(
  button.modifiers.map(({ name }) => name),
  ["button--quiet"],
);

const comment = css.slice(0, css.indexOf("*/") + 2);
const configuration = new CssDocConfiguration();
configuration.setProseSettings({ mode: "plain" });
const full = parseFullDocComment(comment, configuration);
const lite = parseDocComment(comment, configuration);
assert.equal(lite.component, "button");
assert.equal(lite.summary, "Triggers an action.");
assert.equal(lite.component, full.component);
assert.equal(lite.summary, full.summary);

const source = [
  'const size = "big";',
  "/** @component card */",
  "const style = css`.card {} .card--${size} {}`;",
].join("\n");
const require = createRequire(import.meta.url);
const fallback = createNodeEmbeddedOptionsLoader((id) => {
  if (id === "@cssdoc/embedded-estree/oxc") {
    throw new Error("Cannot find native binding.");
  }
  return require(id);
});
for (const options of [
  createBabelEmbeddedOptions("card.js"),
  createOxcEmbeddedOptions("card.js"),
  createNodeEmbeddedOptionsLoader()("card.js"),
  fallback("card.js"),
]) {
  const [card] = parseCssDocsFromSource(source, options);
  assert.deepEqual(
    card.modifiers.map(({ name }) => name),
    ["card--big"],
  );
}

console.log(JSON.stringify({ runtime: "passed", lite: "passed", parsers: "passed" }));
