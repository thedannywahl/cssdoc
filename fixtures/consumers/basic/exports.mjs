import assert from "node:assert/strict";
import { readFileSync, realpathSync } from "node:fs";
import { createRequire } from "node:module";
import { isAbsolute, relative, sep } from "node:path";
import { pathToFileURL } from "node:url";

const require = createRequire(import.meta.url);
const root = realpathSync(process.cwd());
for (const name of process.argv.slice(2)) {
  const manifest = JSON.parse(readFileSync(require.resolve(`${name}/package.json`), "utf8"));
  for (const key of Object.keys(manifest.exports)) {
    const specifier = key === "." ? name : `${name}/${key.slice(2)}`;
    const path = realpathSync(require.resolve(specifier));
    const fromRoot = relative(root, path);
    assert.ok(
      fromRoot !== ".." && !fromRoot.startsWith(`..${sep}`) && !isAbsolute(fromRoot),
      `${specifier} resolves outside the consumer installation`,
    );
    if (path.endsWith(".json")) JSON.parse(readFileSync(path, "utf8"));
    else await import(pathToFileURL(path).href);
  }
}
