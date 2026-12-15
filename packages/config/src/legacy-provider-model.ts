import { CSSDOC_MODEL_SCHEMA_VERSION } from "@cssdoc/core";
import { Ajv } from "ajv";

import modelSchema from "./generated/model-1.0.schema.json" with { type: "json" };

/** Frozen published format accepted by the 1.1 provider reader. */
export const LEGACY_PROVIDER_MODEL_VERSION = "1.0.0";

/** Validates the frozen schema before upgrading the snapshot envelope. */
const validateLegacyModel = new Ajv({ allErrors: true }).compile(modelSchema);

/** Validate the original format before passing a normalized copy to the current model validator. */
export function normalizeLegacyProviderModel(data: object): object {
  if (!validateLegacyModel(data)) {
    const errors = (validateLegacyModel.errors ?? []).map(
      ({ instancePath, message }) => `${instancePath || "/"}: ${message ?? "invalid value"}`,
    );
    throw new TypeError(`Invalid provider model: ${errors.join("; ")}`);
  }
  return { ...data, modelSchemaVersion: CSSDOC_MODEL_SCHEMA_VERSION };
}
