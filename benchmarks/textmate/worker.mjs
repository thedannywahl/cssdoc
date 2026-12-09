import { readFileSync } from "node:fs";
import { performance } from "node:perf_hooks";
import process from "node:process";
import { fileURLToPath } from "node:url";

import { corpusHash, textmateCorpus } from "./corpus.mjs";

/* oxlint-disable node/no-top-level-await, eslint/no-await-in-loop -- Private benchmark startup is measured sequentially. */
const start = performance.now();
const engineName = process.argv[2];
if (engineName !== "fork" && engineName !== "wasm") {
  throw new Error("Expected engine: fork or wasm.");
}

const shiki = await import("shiki");
const corpus = textmateCorpus(process.env.CSSDOC_TEXTMATE_CORPUS);
const grammars = new Map();
for (const language of ["css", "scss", "less", "html", "tsx"]) {
  for (const grammar of (await shiki.bundledLanguages[language]()).default) {
    grammars.set(grammar.scopeName, grammar);
  }
}
for (const file of [
  "../../syntaxes/cssdoc/tmlanguage/cssdoc.injection.tmLanguage.json",
  "../../syntaxes/grammarkdown/tmlanguage/grammarkdown.tmLanguage.json",
  "./grammars/sassdoc.tmLanguage.json",
]) {
  const grammar = JSON.parse(readFileSync(new URL(file, import.meta.url), "utf8"));
  grammars.set(grammar.scopeName, grammar);
}
const theme = (await shiki.bundledThemes["github-light"]()).default;
const importMs = performance.now() - start;

const initStart = performance.now();
let engine;
let onigLib;
if (engineName === "fork") {
  engine = await import("@shikijs/vscode-textmate");
  const oniguruma = await shiki.createOnigurumaEngine(import("shiki/wasm"));
  onigLib = {
    createOnigScanner: (patterns) => oniguruma.createScanner(patterns),
    createOnigString: (source) => oniguruma.createString(source),
  };
} else {
  const { loadWASM } = await import("vscode-textmate/wasm");
  engine = await loadWASM(
    readFileSync(
      fileURLToPath(import.meta.resolve("vscode-textmate/release/wasm/vscode-textmate.wasm")),
    ),
  );
}
const initMs = performance.now() - initStart;
const registryStart = performance.now();
const injected = new Set([
  "source.css",
  "source.css.scss",
  "source.css.less",
  "source.scss",
  "source.less",
  "source.tsx",
  "source.js",
  "text.html.basic",
]);
const missing = new Set();
const registry = new engine.Registry({
  theme,
  ...(onigLib ? { onigLib } : {}),
  loadGrammar: (scope) => {
    const grammar = grammars.get(scope);
    if (!grammar) {
      missing.add(scope);
      return null;
    }
    return engineName === "wasm"
      ? engine.parseRawGrammar(JSON.stringify(grammar), `${scope}.json`)
      : grammar;
  },
  getInjections: (scope) => (injected.has(scope) ? ["text.cssdoc"] : []),
});
const loaded = new Map();
for (const scope of new Set(corpus.map((file) => file.scope))) {
  const grammar = await registry.loadGrammarWithConfiguration(scope, 1, {
    balancedBracketSelectors: ["*"],
  });
  if (!grammar) throw new Error(`Missing benchmark grammar: ${scope}`);
  loaded.set(scope, grammar);
}
const grammarLoadMs = performance.now() - registryStart;

function tokenizeFile(file, binary, capture) {
  const grammar = loaded.get(file.scope);
  const result = [];
  let state = engine.INITIAL;
  for (const line of file.lines) {
    const tokens = binary ? grammar.tokenizeLine2(line, state) : grammar.tokenizeLine(line, state);
    state = tokens.ruleStack;
    if (capture) result.push(binary ? [...tokens.tokens] : tokens.tokens);
  }
  return result;
}

function tokenize(binary, capture) {
  return corpus.flatMap((file) => tokenizeFile(file, binary, capture));
}

const firstStart = performance.now();
loaded.get(corpus[0].scope).tokenizeLine(corpus[0].lines[0], engine.INITIAL);
const firstTokenizeMs = performance.now() - firstStart;
const firstCorpusStart = performance.now();
const scopes = tokenize(false, true);
const firstCorpusMs = performance.now() - firstCorpusStart;
const binary = tokenize(true, true);
const warm = { scopes: [], binary: [] };
for (let i = 0; i < 2; i++) {
  tokenize(false, false);
  tokenize(true, false);
}
for (let i = 0; i < 5; i++) {
  for (const mode of ["scopes", "binary"]) {
    const before = performance.now();
    tokenize(mode === "binary", false);
    warm[mode].push(performance.now() - before);
  }
}
registry.dispose();
process.stdout.write(
  JSON.stringify({
    engine: engineName,
    corpusHash: corpusHash(corpus),
    missing: [...missing].sort((a, b) => a.localeCompare(b)),
    timings: { importMs, initMs, grammarLoadMs, firstTokenizeMs, firstCorpusMs, warm },
    maxRss: process.resourceUsage().maxRSS,
    scopes,
    binary,
  }),
);
/* oxlint-enable node/no-top-level-await, eslint/no-await-in-loop */
