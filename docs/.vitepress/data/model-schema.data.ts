import { cssDocSchema } from "../../../packages/core/src/generated/model-schema.ts";

/** JSON Schema displayed on the model-format reference page. */
export declare const data: string;

/** Loads the current schema for authoring and release snapshots. */
const loader = {
  watch: "../../../packages/core/src/generated/model-schema.ts",
  load(): typeof data {
    return JSON.stringify(cssDocSchema, null, 2);
  },
};

export default loader;
