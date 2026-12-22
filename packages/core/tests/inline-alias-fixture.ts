import {
  CssDocConfiguration,
  CssDocTagDefinition,
  type CssDocEntry,
  parseCssDocs,
} from "@cssdoc/core";

export function inlineAliasFixture(alias: string): {
  configuration: CssDocConfiguration;
  entry: CssDocEntry;
} {
  const configuration = new CssDocConfiguration();
  configuration.addTagDefinition(
    new CssDocTagDefinition({ tagName: alias, syntaxKind: "inline", aliasFor: "link" }),
  );
  configuration.addTagDefinition(
    new CssDocTagDefinition({
      tagName: "priority",
      syntaxKind: "block",
      customBlock: {
        identity: "example/priority",
        revision: 1,
        placement: "header",
        value: { kind: "boolean" },
      },
    }),
  );
  const [entry] = parseCssDocs(
    `/** @component card\n * @priority true - See {@${alias} secret | detail}.\n */ .card {}`,
    { configuration },
  );
  return { configuration, entry };
}
