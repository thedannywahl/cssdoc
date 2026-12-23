import type { InterpolationResolver } from "@cssdoc/embedded";

export const outputInterpolationFixture: {
  css: string;
  sourceKey: string;
  lang: "js";
  resolveInterpolations: InterpolationResolver;
} = {
  css: `/** @component card */ const style = css\`.card {} .card--\${size} {}\`;`,
  sourceKey: "card.js",
  lang: "js",
  resolveInterpolations: (_source, projection) =>
    projection.interpolations.map((range) => ({ ...range, kind: "literal", value: "big" })),
};
