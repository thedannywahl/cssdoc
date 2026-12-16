import { CSSDOC_MODEL_SCHEMA_VERSION } from "@cssdoc/core";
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
