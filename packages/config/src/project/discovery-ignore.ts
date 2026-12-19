import { existsSync, readFileSync } from "node:fs";
import { dirname, parse, relative, resolve, sep } from "node:path";

import ignore, { type Ignore } from "ignore";

/** Rules defined in one directory. */
interface IgnoreLayer {
  directory: string;
  matcher: Ignore;
}

/** Load an ignore file when present. */
function readLayer(directory: string, name: string): IgnoreLayer | undefined {
  const file = resolve(directory, name);
  return existsSync(file)
    ? { directory, matcher: ignore().add(readFileSync(file, "utf8")) }
    : undefined;
}

/** Find the enclosing repository, including Git worktrees. */
function gitRoot(directory: string): string | undefined {
  let current = directory;
  const { root } = parse(current);
  for (;;) {
    if (existsSync(resolve(current, ".git"))) return current;
    if (current === root) return undefined;
    current = dirname(current);
  }
}

/** Git ignore layers from the repository root through the effective project root. */
export function discoveryIgnoreLayers(root: string): IgnoreLayer[] {
  const base = gitRoot(root) ?? root;
  const directories: string[] = [];
  let current = root;
  for (;;) {
    directories.push(current);
    if (current === base) break;
    current = dirname(current);
  }
  return directories.reverse().flatMap((directory) => {
    const layer = readLayer(directory, ".gitignore");
    return layer ? [layer] : [];
  });
}

/** Append rules owned by a traversed directory. */
export function nestedIgnoreLayers(directory: string, layers: IgnoreLayer[]): IgnoreLayer[] {
  const layer = readLayer(directory, ".gitignore");
  return layer ? [...layers, layer] : layers;
}

/** Load the project-specific ignore file independently of Git rules. */
export function cssdocIgnoreLayer(root: string): IgnoreLayer[] {
  const layer = readLayer(root, ".cssdocignore");
  return layer ? [layer] : [];
}

/** Apply ordered rules to a file or directory under their owning directories. */
export function discoveryIgnored(path: string, directory: boolean, layers: IgnoreLayer[]): boolean {
  let ignored = false;
  for (const layer of layers) {
    const key = relative(layer.directory, path).split(sep).join("/") + (directory ? "/" : "");
    const result = layer.matcher.test(key);
    if (result.ignored) ignored = true;
    else if (result.unignored) ignored = false;
  }
  return ignored;
}
