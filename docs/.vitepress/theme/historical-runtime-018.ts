import * as core from "@cssdoc/core-018";
import * as embedded from "@cssdoc/embedded-018";
import * as index from "@cssdoc/index-018";
import * as providers from "@cssdoc/providers-018";

import { createHistoricalRuntime } from "./historical-runtime.ts";
import type { HistoricalRuntime } from "./historical-runtime.ts";

/** Runtime functions from the 0.18 release. */
export const runtime: HistoricalRuntime = createHistoricalRuntime({
  parse: core.parseCssDocs,
  toMermaid: core.toMermaid,
  scanClassUsages: embedded.scanClassUsages,
  createIndex: index.createIndex,
  cssValueSites: index.cssValueSites,
  ...providers,
});
