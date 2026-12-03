import { Ajv, type ValidateFunction } from "ajv";

import { cssDocSchema } from "../schema.ts";
import type { RawConfig } from "./types.ts";

/** Schema validator configured to collect all config errors. */
const ajv = new Ajv({ allErrors: true });
ajv.addKeyword({ keyword: "markdownDescription", schemaType: "string", valid: true });
/** Compiled validator for the raw configuration shape. */
export const validateRawConfigSchema: ValidateFunction<RawConfig> =
  ajv.compile<RawConfig>(cssDocSchema);
