import {
  CSSDOC_MODEL_SCHEMA_VERSION,
  type CssDocCustomBlockOccurrence,
  type CssDocEntry,
} from "@cssdoc/core";
import { Ajv, type ErrorObject } from "ajv";

import modelSchema from "./generated/model-1.0.schema.json" with { type: "json" };

/** Frozen published format accepted by the 1.1 provider reader. */
export const LEGACY_PROVIDER_MODEL_VERSION = "1.0.0";

/** Validates the frozen schema before upgrading the snapshot envelope. */
const validateLegacyModel = new Ajv({ allErrors: true }).compile(modelSchema);

/** Keeps validation failures explicit even if the validator provides incomplete diagnostics. */
function legacyProviderValidationError(
  details: readonly ErrorObject[] | null | undefined,
): TypeError {
  if (!details?.length) {
    return new TypeError("Invalid provider model: validator returned no error details");
  }
  const errors = details.map(
    ({ instancePath, message }) => `${instancePath || "/"}: ${message ?? "invalid value"}`,
  );
  return new TypeError(`Invalid provider model: ${errors.join("; ")}`);
}

/** Validate the original format before passing a normalized copy to the current model validator. */
export function normalizeLegacyProviderModel(data: object): object {
  if (!validateLegacyModel(data)) {
    throw legacyProviderValidationError(validateLegacyModel.errors);
  }
  return { ...data, modelSchemaVersion: CSSDOC_MODEL_SCHEMA_VERSION };
}

/** Reconstructs only what the 1.0 snapshot actually recorded, without inferring tag kinds. */
export function normalizeLegacyProviderEntries(
  entries: CssDocEntry[],
  version: unknown,
): CssDocEntry[] {
  if (version !== LEGACY_PROVIDER_MODEL_VERSION) return entries;
  return entries.map((entry) => {
    const occurrences: CssDocCustomBlockOccurrence[] = Object.entries(
      entry.customBlocks ?? {},
    ).flatMap(([tagName, values]) =>
      values.map((rawText) => ({ state: "untyped", tagName, rawText, private: false })),
    );
    return occurrences.length > 0
      ? { ...entry, customBlockData: { declarations: [], occurrences } }
      : entry;
  });
}
