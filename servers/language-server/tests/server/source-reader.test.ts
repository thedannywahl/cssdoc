import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

import { expect, test, vi } from "vite-plus/test";

import { createIndexableReader } from "../../src/server/source-reader.ts";

test("reads stylesheets and projects unsaved embedded documents before using disk", () => {
  const directory = mkdtempSync(join(tmpdir(), "cssdoc-source-reader-"));
  const css = join(directory, "card.css");
  const host = join(directory, "card.ts");
  const open = vi.fn<(uri: string) => string | undefined>((uri) =>
    uri === pathToFileURL(host).href ? "const sheet = css`.unsaved { color: red }`;" : undefined,
  );
  const warn = vi.fn<(message: string) => void>();
  const read = createIndexableReader(open, warn);
  try {
    writeFileSync(css, ".disk { color: blue }");
    writeFileSync(host, "const sheet = css`.disk {}`;");

    expect(read(css)).toBe(".disk { color: blue }");
    expect(read(host)).toContain(".unsaved { color: red }");
    expect(read(host)).not.toContain(".disk");
    expect(read(join(directory, "missing.css"))).toBe("");
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("Cannot read"));
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});
