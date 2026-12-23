import { migrateCssDocDirectivesText } from "../../src/migrate.ts";

export function migrateCss(
  source: string,
  options: Partial<Parameters<typeof migrateCssDocDirectivesText>[1]> = {},
): ReturnType<typeof migrateCssDocDirectivesText> {
  return migrateCssDocDirectivesText(source, {
    sourceVersion: "0.20.x",
    path: "card.css",
    ...options,
  });
}
