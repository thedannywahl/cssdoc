import {
  CssDocConfiguration,
  CssDocTagDefinition,
  type CssDocTagDefinitionOptions,
} from "../../packages/core/src/configuration.ts";
import type { CssDocEntry } from "../../packages/core/src/model.ts";
import { parseCssDocs } from "../../packages/core/src/parse.ts";

const defaultOptions = { allowMultiple: true, inlineTags: ["private"] };

export function optionalBooleanPriorityEntry(): CssDocEntry {
  const configuration = new CssDocConfiguration();
  configuration.addTagDefinition(
    new CssDocTagDefinition({
      tagName: "priority",
      syntaxKind: "block",
      customBlock: {
        identity: "example/priority",
        revision: 1,
        placement: "header",
        value: { kind: "boolean" },
        optional: true,
      },
    }),
  );
  const [entry] = parseCssDocs("/** @component card\n * @priority\n */ .card {}", {
    configuration,
  });
  if (entry === undefined) throw new Error("Expected an optional priority entry");

  return entry;
}

export function priorityTagDefinitionOptions(
  values: string[],
  options: { allowMultiple?: boolean; inlineTags?: string[] } = defaultOptions,
): CssDocTagDefinitionOptions {
  return {
    tagName: "priority",
    syntaxKind: "block",
    ...(options.allowMultiple === undefined ? {} : { allowMultiple: options.allowMultiple }),
    customBlock: {
      identity: "example/priority",
      revision: 1,
      placement: "header",
      value: { kind: "enum", values },
      ...(options.inlineTags === undefined ? {} : { inlineTags: options.inlineTags }),
    },
  };
}
