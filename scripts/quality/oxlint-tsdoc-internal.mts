import { rules } from "eslint-plugin-tsdoc-require-2";

// Oxlint loads each plugin module once. Expose the same rule under a separate name so its
// internal-function options can coexist with the workspace-wide exported declaration rule.
/** Internal-declaration instance of the shared TSDoc rule. */
const internalTSDoc: { rules: Pick<typeof rules, "require"> } = {
  rules: { require: rules.require },
};

export default internalTSDoc;
