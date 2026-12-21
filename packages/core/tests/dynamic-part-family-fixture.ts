import { parseCssDocs } from "@cssdoc/core";

export function dynamicPartFamilyFixture(): ReturnType<typeof parseCssDocs> {
  const css =
    "/** @component card\n * @part .card__item-* - Dynamic items.\n */ .card {} .card__item-aaaa {}";
  const start = css.indexOf("aaaa");
  return parseCssDocs(css, {
    interpolations: [{ start, end: start + 4, kind: "dynamic" }],
  });
}
