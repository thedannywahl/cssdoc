import { parseCssDocs } from "@cssdoc/core";

export function dynamicPartFamilyInput(comment: string): {
  css: string;
  interpolations: Array<{ start: number; end: number; kind: "dynamic" }>;
} {
  const css = `${comment} .card {} .card__item-aaaa {}`;
  const start = css.indexOf("aaaa");
  return { css, interpolations: [{ start, end: start + 4, kind: "dynamic" }] };
}

export function dynamicPartFamilyFixture(): ReturnType<typeof parseCssDocs> {
  const { css, interpolations } = dynamicPartFamilyInput(
    "/** @component card\n * @part .card__item-* - Dynamic items.\n */",
  );
  return parseCssDocs(css, { interpolations });
}
