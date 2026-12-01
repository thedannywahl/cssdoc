import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { CssDocConfiguration, parseDocComment as parseFullDocComment } from "@cssdoc/core";
import { parseDocComment } from "@cssdoc/core/lite";
import { parseCssDocs } from "@cssdoc/cssdoc";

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

console.log(JSON.stringify({ runtime: "passed", lite: "passed" }));
