import { parse } from "@babel/parser";
import { parseSync } from "oxc-parser";
import { expect } from "vite-plus/test";

export function parsePrograms(
  source: string,
): Array<ReturnType<typeof parseSync>["program"] | ReturnType<typeof parse>["program"]> {
  const oxc = parseSync("fixture.ts", source, { sourceType: "module" });
  const babel = parse(source, { sourceType: "module", plugins: ["estree", "typescript"] }).program;

  expect(oxc.errors).toEqual([]);

  return [oxc.program, babel];
}
