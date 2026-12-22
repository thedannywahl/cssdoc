import type { CssDocEntry } from "@cssdoc/core";

import type { HistoricalEntry } from "../../historical-runtime.ts";

/** Entries rendered by the workspace and release-pinned playgrounds. */
export type PlaygroundEntry = CssDocEntry | HistoricalEntry;
