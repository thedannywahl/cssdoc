import { parseCssDocsFromSource, projectCssWithInterpolations } from "@cssdoc/embedded";
import { parseSync } from "oxc-parser";

export function createRecordFixture(source: string): {
  projection: ReturnType<typeof projectCssWithInterpolations>;
  entries: ReturnType<typeof parseCssDocsFromSource>;
  program: ReturnType<typeof parseSync>["program"];
} {
  const projection = projectCssWithInterpolations(source, { host: "js" });
  const entries = parseCssDocsFromSource(source, { host: "js" });
  const { program } = parseSync("fixture.ts", source, { sourceType: "module" });
  return { projection, entries, program };
}
