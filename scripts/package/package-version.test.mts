import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, expect, test } from "vite-plus/test";

import { readPackageVersion } from "./package-version.mts";

const directories: string[] = [];

afterEach(() => {
  for (const directory of directories.splice(0)) {
    rmSync(directory, { recursive: true, force: true });
  }
});

function manifest(content: string) {
  const directory = mkdtempSync(join(tmpdir(), "cssdoc-package-version-"));
  directories.push(directory);
  const file = join(directory, "package.json");
  writeFileSync(file, content);
  return file;
}

test("reads the supplied manifest without imposing a release-version grammar", () => {
  const file = manifest('{"name":"fixture","version":"workspace-build"}');

  expect(readPackageVersion(file)).toBe("workspace-build");

  writeFileSync(file, '{"version":"1.0.0-rc.2"}');

  expect(readPackageVersion(file)).toBe("1.0.0-rc.2");
});

test.each(["null", "[]", "{}", '{"version":null}', '{"version":1}'])(
  "rejects a manifest without a string version: %s",
  (content) => {
    const file = manifest(content);

    expect(() => readPackageVersion(file)).toThrow(TypeError);
    expect(() => readPackageVersion(file)).toThrow(`Invalid package manifest: ${file}.`);
  },
);

test("propagates malformed JSON and missing-file failures", () => {
  const file = manifest('{"version":');

  expect(() => readPackageVersion(file)).toThrow(SyntaxError);

  rmSync(file);

  expect(() => readPackageVersion(file)).toThrow("ENOENT");
});
