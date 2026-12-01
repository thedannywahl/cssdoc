import * as core from "@cssdoc/core-020";
import * as embedded from "@cssdoc/embedded-020";
import * as index from "@cssdoc/index-020";
import * as providers from "@cssdoc/providers-020";

import { createHistoricalRuntime } from "./historical-runtime.ts";
import type { HistoricalRuntime } from "./historical-runtime.ts";

/** Runtime functions from the 0.20 release. */
export const runtime: HistoricalRuntime = createHistoricalRuntime({
  parse: core.parseCssDocs,
  toMermaid: core.toMermaid,
  scanClassUsages: embedded.scanClassUsages,
  createIndex: index.createIndex,
  cssValueSites: index.cssValueSites,
  ...providers,
});
