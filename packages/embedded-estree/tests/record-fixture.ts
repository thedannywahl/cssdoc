import { parseCssDocsFromSource, projectCssWithInterpolations } from "@cssdoc/embedded";
import { parseSync } from "oxc-parser";

export function createRecordFixture(
  source: string,
  options?: Parameters<typeof projectCssWithInterpolations>[1],
): {
  projection: ReturnType<typeof projectCssWithInterpolations>;
  entries: ReturnType<typeof parseCssDocsFromSource>;
  program: ReturnType<typeof parseSync>["program"];
} {
  const effectiveOptions = options ?? { host: "js" };
  const projection = projectCssWithInterpolations(source, effectiveOptions);
  const entries = parseCssDocsFromSource(source, effectiveOptions);
  const { program } = parseSync("fixture.ts", source, { sourceType: "module" });
  return { projection, entries, program };
}
