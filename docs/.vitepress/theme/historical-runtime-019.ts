import * as release from "../../archive/0.19/snapshot/runtime.js";
import { createHistoricalRuntime } from "./historical-runtime.ts";
import type { HistoricalRuntime } from "./historical-runtime.ts";

/** Runtime functions bundled from the v0.19.0 source. */
export const runtime: HistoricalRuntime = createHistoricalRuntime({
  parse: release.parseCssDocs,
  ...release,
});
