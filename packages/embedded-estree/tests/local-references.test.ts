import { parse } from "@babel/parser";
import { projectCssWithInterpolations } from "@cssdoc/embedded";
import { parseSync } from "oxc-parser";
import { expect, test } from "vite-plus/test";

import { findEstreeLocalReferences } from "../src/index.ts";

test("finds direct component and composition references with UTF-16 offsets", () => {
  const source = [
    'const label = "😀";',
    "const Button = styled.button`.button {}`;",
    "const shared = css`.shared {}`;",
    "const sheet = css`${shared} ${Button}:hover .card {}`;",
  ].join("\n");
  const projection = projectCssWithInterpolations(source, { host: "js" });
  const oxc = parseSync("fixture.ts", source, { sourceType: "module" });
  const babel = parse(source, { sourceType: "module", plugins: ["estree", "typescript"] }).program;

  expect(oxc.errors).toEqual([]);

  for (const program of [oxc.program, babel]) {
    const references = findEstreeLocalReferences(program, projection);

    expect(
      references.map(({ start, end, target }) => [
        source.slice(start, end),
        target.name,
        target.kind,
        source.slice(target.start, target.end),
      ]),
    ).toEqual([
      ["${shared}", "shared", "composition", ".shared {}"],
      ["${Button}", "Button", "component", ".button {}"],
    ]);
  }
});

test("resolves a local template within its lexical scope", () => {
  const source = [
    "function render() {",
    "  const Button = styled.button`.button {}`;",
    "  return css`${Button}:hover .card {}`;",
    "}",
  ].join("\n");
  const { program } = parseSync("fixture.ts", source, { sourceType: "module" });
  const projection = projectCssWithInterpolations(source, { host: "js" });

  expect(findEstreeLocalReferences(program, projection).map(({ target }) => target.name)).toEqual([
    "Button",
  ]);
});

test.each([
  [
    "outside its lexical scope",
    "{ const Button = styled.button`.button {}`; }",
    "const sheet = css`${Button}:hover .card {}`;",
  ],
  [
    "before initialization",
    "const sheet = css`${Button}:hover .card {}`;",
    "const Button = styled.button`.button {}`;",
  ],
  ["inside its own initializer", "const Button = styled.button`${Button}:hover {}`;", ""],
  [
    "with a shadowing declaration",
    "const Button = styled.button`.button {}`; function f(Button: unknown) {}",
    "const sheet = css`${Button}:hover .card {}`;",
  ],
  [
    "with a possible write",
    "let Button = styled.button`.button {}`; Button = other;",
    "const sheet = css`${Button}:hover .card {}`;",
  ],
  [
    "with dynamic scope",
    'const Button = styled.button`.button {}`; eval("anything");',
    "const sheet = css`${Button}:hover .card {}`;",
  ],
])("leaves a template binding unresolved %s", (_reason, declaration, use) => {
  const source = `${declaration}\n${use}`;
  const { program } = parseSync("fixture.ts", source, { sourceType: "module" });
  const projection = projectCssWithInterpolations(source, { host: "js" });

  expect(findEstreeLocalReferences(program, projection)).toEqual([]);
});
