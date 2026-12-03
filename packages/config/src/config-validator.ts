import { Ajv, type ValidateFunction } from "ajv";

import type { RawConfig } from "./config-types.ts";
import { cssDocSchema } from "./schema.ts";

/** Schema validator configured to collect all config errors. */
const ajv = new Ajv({ allErrors: true });
/** Compiled validator for the raw configuration shape. */
export const validateRawConfigSchema: ValidateFunction<RawConfig> =
  ajv.compile<RawConfig>(cssDocSchema);
