import { createHash } from "node:crypto";
import { globSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../../", import.meta.url));

const cases = [
  {
    file: "synthetic/multiline.css",
    scope: "source.css",
    text: "/** @component card\n * @example\n * ```css\n * .card { color: red }\n * ```\n */\n.card {}",
  },
  {
    file: "synthetic/comments.scss",
    scope: "source.css.scss",
    text: "$color: red;\n/** @component card */\n.card { // comment\n &.card--busy { color: $color; }\n}",
  },
  {
    file: "synthetic/comments.less",
    scope: "source.css.less",
    text: "@color: red;\n/** @component card */\n.card { // comment\n &.card--busy { color: @color; }\n}",
  },
  {
    file: "synthetic/embedded.html",
    scope: "text.html.basic",
    text: "<style>\n/** @component card */\n.card { color: red }\n</style>",
  },
  {
    file: "synthetic/embedded.tsx",
    scope: "source.tsx",
    text: "const style = css`\n/** @component card */\n.card { color: red }\n`;",
  },
  {
    file: "synthetic/unicode.css",
    scope: "source.css",
    text: "/** @component café - \u{1F642} */\n.café { content: '\uD800'; }\n",
  },
  {
    file: "synthetic/long.css",
    scope: "source.css",
    text: `/** @component long */\n.long { --value: ${"a".repeat(8192)}; }`,
  },
];

export function textmateCorpus(kind = "expanded") {
  if (kind !== "representative" && kind !== "expanded") {
    throw new Error(`Unknown TextMate corpus: ${kind}`);
  }
  const examples = globSync("examples/**/*.css", { cwd: root })
    .sort()
    .map((file) => ({
      file,
      scope: "source.css",
      text: readFileSync(resolve(root, file), "utf8"),
    }));
  const grammar = {
    file: "packages/spec/grammar/CssDoc.grammarkdown",
    scope: "source.grammarkdown",
    text: readFileSync(resolve(root, "packages/spec/grammar/CssDoc.grammarkdown"), "utf8"),
  };
  return [...examples, grammar, ...(kind === "expanded" ? cases : [])].map(
    ({ file, scope, text }) => ({
      file,
      scope,
      lines: text.split("\n").map((line) => (line.endsWith("\r") ? line.slice(0, -1) : line)),
    }),
  );
}

export function corpusHash(corpus) {
  return createHash("sha256").update(JSON.stringify(corpus)).digest("hex");
}
