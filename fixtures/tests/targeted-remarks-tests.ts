import { expect, test } from "vite-plus/test";

import { CssDocConfiguration } from "../../packages/core/src/configuration.ts";
import type { CssDocEntry } from "../../packages/core/src/model.ts";
import { parseCssDocs } from "../../packages/core/src/parse.ts";
import { expectPrivateLinkOutput } from "./private-output-assertions.ts";
import { TARGETED_REMARK_LINKS_CSS } from "./render-fixtures.ts";

function targetedRemarksEntry(mode: "markdown" | "plain"): CssDocEntry {
  const configuration = new CssDocConfiguration();
  configuration.setProseSettings({ mode });
  const [entry] = parseCssDocs(TARGETED_REMARK_LINKS_CSS, { configuration });
  if (entry === undefined) throw new Error("Expected a targeted remarks entry");

  return entry;
}

export function testTargetedRemarksLinks(
  render: (entry: ReturnType<typeof targetedRemarksEntry>, includePrivate: boolean) => string,
  publicLink: string,
  privateMarker: string,
  privateLink: string,
): void {
  test.each(["markdown", "plain"] as const)(
    "targeted remarks render resolved links in %s mode",
    (mode) => {
      expect.hasAssertions();

      const entry = targetedRemarksEntry(mode);

      expectPrivateLinkOutput(
        (includePrivate) => render(entry, includePrivate),
        publicLink,
        privateMarker,
        privateLink,
      );
    },
  );
}
