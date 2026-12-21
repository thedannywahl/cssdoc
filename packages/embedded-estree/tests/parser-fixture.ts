import { parse } from "@babel/parser";
import { parseSync } from "oxc-parser";

export function parsePrograms(source: string): {
  oxc: ReturnType<typeof parseSync>;
  babel: ReturnType<typeof parse>["program"];
} {
  const oxc = parseSync("fixture.ts", source, { sourceType: "module" });
  const babel = parse(source, { sourceType: "module", plugins: ["estree", "typescript"] }).program;
  return { oxc, babel };
}
