import type { JSSyntaxElement } from "eslint";

import {
  customPropertyError,
  customPropertyName,
  customPropertyValue,
  propertyRegistration,
} from "../custom-properties.ts";
import { ruleContext } from "./context.ts";
import type { RuleModule } from "./types.ts";

/**
 * Validates custom property usage against documented syntax and constraints.
 * Ensures CSS custom properties follow declared @property specifications.
 */
export const validCustomProperties: RuleModule = {
  meta: {
    type: "problem",
    docs: { description: "Validate custom property usage against documented syntax." },
    schema: [],
  },
  create(rawContext) {
    const context = ruleContext(rawContext);
    const definitions = new Map<string, string>();
    const declarations: JSSyntaxElement[] = [];

    return {
      Atrule(node: JSSyntaxElement): void {
        const registration = propertyRegistration(node);
        if (registration) definitions.set(...registration);
      },
      Declaration(node: JSSyntaxElement): void {
        if (customPropertyName(node)) declarations.push(node);
      },
      "StyleSheet:exit"(): void {
        for (const node of declarations) {
          const propertyName = customPropertyName(node);
          if (!propertyName) continue;
          const syntax = definitions.get(propertyName);
          if (!syntax) continue;
          const message = customPropertyError(propertyName, syntax, customPropertyValue(node));
          if (message) context.report({ node, message });
        }
      },
    };
  },
};
