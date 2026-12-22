import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";

import { INTERNAL_RECORD_CSS } from "./render-fixtures.ts";

export function internalRecordProjection(
  prefix: string,
  extension: string,
  build: (options: {
    css: string;
    sourceKey: string;
    outDir: string;
    includeInternal?: boolean;
  }) => { entries: Array<{ name: string }>; pages: string[]; indexPath: string },
): {
  publicNames: string[];
  publicPages: string[];
  publicIndex: string;
  internalNames: string[];
  internalPage: string;
} {
  const outDir = mkdtempSync(join(tmpdir(), prefix));
  const options = { css: INTERNAL_RECORD_CSS, sourceKey: "fixture.css", outDir };
  try {
    const publicBuild = build(options);
    const publicNames = publicBuild.entries.map((entry) => entry.name);
    const publicPages = publicBuild.pages.map((path) => basename(path));
    const publicIndex = readFileSync(publicBuild.indexPath, "utf8");
    const internalBuild = build({ ...options, includeInternal: true });
    const internalNames = internalBuild.entries.map((entry) => entry.name);
    const internalPage = readFileSync(join(outDir, `author-note.${extension}`), "utf8");
    return { publicNames, publicPages, publicIndex, internalNames, internalPage };
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
}
