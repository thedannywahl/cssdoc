import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

import { parseDocsVersions } from "../../docs/.vitepress/versions/version-registry.ts";
import type { PublicationIdentity } from "./publication-proof.mts";
import { compareReleases } from "./release-version.mts";

/** Git tree entries needed for safe Changeset reconciliation. */
type Entry = { mode: string; oid: string };
/** Documentation version state including author-maintained extra fields. */
type Registry = ReturnType<typeof parseDocsVersions>;
/** The registry is merged separately from generated text patches. */
const registryPath = "docs/.vitepress/versions/versions.jsonc";
/** Only explicitly selected, merged hotfix PRs may contribute these source trees. */
const hotfixPath =
  /^(?:packages|emitters|generators|plugins|servers)\/[^/]+\/(?:src|test|tests)\/|^syntaxes\/[^/]+\/[^/]+\/(?:src|test|tests)\//;
/** Release notes consumed by versioning are reconciled individually. */
const changesetPath = /^\.changeset\/(?:pre\/)?[^/]+\.md$/;
/** Version preparation owns only these generated manifests, links, snapshots, and schema metadata. */
const managedWorkspaceFile =
  /^(?:(?:packages|emitters|generators|plugins|servers)\/[^/]+|syntaxes\/[^/]+\/[^/]+)\/(?:package\.json|CHANGELOG\.md|README\.md)$/;
/** Specific generated version fields outside workspace manifests. */
const managedFiles = new Set([
  "package.json",
  "docs/package.json",
  "docs/CHANGELOG.md",
  "pnpm-lock.yaml",
  "CHANGELOG.md",
  "release-channel.json",
  ".changeset/pre.json",
  "packages/rules/src/docs.ts",
  "packages/config/src/schema.ts",
  "packages/config/cssdoc.schema.json",
  "packages/core/src/generated/model-schema.ts",
  "schemas/cssdoc.schema.json",
  "servers/vscode/schemas/cssdoc.schema.json",
  "servers/zed/extension.toml",
  "servers/zed/Cargo.toml",
  "servers/zed/Cargo.lock",
  "servers/zed/src/lib.rs",
  registryPath,
]);
/** Execute Git with explicit arguments in an owned checkout. */
function git(root: string, ...args: string[]): string {
  return execFileSync("git", args, {
    cwd: root,
    encoding: "utf8",
    maxBuffer: 100 * 1024 * 1024,
  }).trim();
}

/** Merge release registry entries without replacing a newer main preview or dropping entries. */
export function mergeReleaseRegistry(main: Registry, release: Registry, base?: Registry): Registry {
  const versions = { ...main.versions };
  for (const [key, incoming] of Object.entries(release.versions)) {
    const current = versions[key];
    if (!Object.hasOwn(versions, key)) {
      versions[key] = incoming;
    } else if (compareReleases(incoming.release, current.release) > 0) {
      versions[key] = { ...incoming, ...current, release: incoming.release };
    }
  }
  assertRegistryPointers(versions, main);
  assertRegistryPointers(versions, release);
  const latest =
    compareReleases(versions[release.latest].release, versions[main.latest].release) > 0
      ? release.latest
      : main.latest;
  const consumed = consumedPreview(main, release, base, latest);
  if (consumed) delete versions[consumed];
  const { next: mainNext, ...rest } = main;
  const next = consumed ? undefined : (mainNext ?? release.next);
  return { ...rest, latest, ...(next ? { next } : {}), versions };
}

/** A stable release removes only a preview unchanged since the release source. */
function consumedPreview(
  main: Registry,
  release: Registry,
  base: Registry | undefined,
  latest: string,
): string | undefined {
  const next = base?.next;
  if (!base || !next || main.next !== next || latest === next || release.next) return undefined;
  if (Object.hasOwn(release.versions, next)) return undefined;
  return JSON.stringify(main.versions[next]) === JSON.stringify(base.versions[next])
    ? next
    : undefined;
}

/** Reject registry pointers that do not name a merged entry. */
function assertRegistryPointers(versions: Registry["versions"], registry: Registry): void {
  if (
    !Object.hasOwn(versions, registry.latest) ||
    (registry.next && !Object.hasOwn(versions, registry.next))
  ) {
    throw new Error("Documentation registry contains a missing version pointer.");
  }
}

/** Read the exact regular files in a commit, rejecting links and submodules when selected. */
function entries(root: string, ref: string): Map<string, Entry> {
  const records = execFileSync("git", ["ls-tree", "-r", "-z", ref], {
    cwd: root,
    encoding: "utf8",
    maxBuffer: 100 * 1024 * 1024,
  })
    .split("\0")
    .filter(Boolean);
  return new Map(
    records.map((record) => {
      const tab = record.indexOf("\t");
      const [mode, kind, oid] = record.slice(0, tab).split(" ");
      if (tab === -1 || !mode || !kind || !oid) throw new Error("Malformed Git tree entry.");
      return [record.slice(tab + 1), { mode: kind === "blob" ? mode : kind, oid }];
    }),
  );
}

/** Stage a blob without executing or checking out its contents. */
function stage(root: string, path: string, entry: Entry | undefined): void {
  if (!entry) {
    git(root, "update-index", "--force-remove", "--", path);
    return;
  }
  if (!["100644", "100755"].includes(entry.mode)) throw new Error(`Unsafe release file: ${path}`);
  git(root, "update-index", "--add", "--cacheinfo", `${entry.mode},${entry.oid},${path}`);
}

/** Apply a three-way patch to the owned index; any unresolved conflict aborts preparation. */
function applyPatch(root: string, patch: Buffer): void {
  if (patch.length === 0) return;
  const result = spawnSync("git", ["apply", "--cached", "--3way", "--binary", "-"], {
    cwd: root,
    input: patch,
    encoding: "utf8",
    maxBuffer: 100 * 1024 * 1024,
  });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error(`Reconciliation conflicts require manual resolution: ${result.stderr.trim()}`);
  }
}

/** Produce a patch for selected paths, never executing release or generated files. */
function diff(root: string, before: string, after: string, paths: string[]): Buffer {
  return execFileSync(
    "git",
    ["diff", "--binary", "--full-index", "--no-renames", before, after, "--", ...paths],
    {
      cwd: root,
      maxBuffer: 100 * 1024 * 1024,
    },
  );
}

/** Reviewed tooling fixes may be carried, but privileged workflows and dependency manifests may not. */
function isHotfixSourcePath(path: string): boolean {
  return (
    hotfixPath.test(path) ||
    path.startsWith("scripts/") ||
    path === "RELEASING.md" ||
    path === ".github/actions/pull-request-target.json"
  );
}

/** Only opt-in source/test/tooling paths from separately authenticated hotfix commits may be carried. */
export function hotfixSourcePaths(paths: string[]): string[] {
  const source = paths.filter((path) => isHotfixSourcePath(path));
  const forbidden = paths.filter(
    (path) =>
      !isHotfixSourcePath(path) && !path.startsWith(".changeset/") && !path.startsWith("docs/"),
  );
  if (source.length === 0 || forbidden.length > 0) {
    throw new Error(
      `Hotfix contains no source changes or unsupported paths: ${forbidden.join(", ")}`,
    );
  }
  return source;
}

/** Restrict generated release changes to managed paths. */
function managedReleasePath(path: string): boolean {
  return (
    managedFiles.has(path) ||
    managedWorkspaceFile.test(path) ||
    changesetPath.test(path) ||
    ["docs/releases/", "docs/current/", "docs/archive/", "docs/next/", "docs/stable/"].some(
      (prefix) => path.startsWith(prefix),
    )
  );
}

/** Retire consumed preview sources only when main has no newer or edited authoring work. */
function consumedPreviewSources(
  root: string,
  main: string,
  base: string,
  version: string,
): boolean {
  const before = entries(root, base);
  const current = entries(root, main);
  const released = entries(root, version);
  if ([...released.keys()].some((path) => path.startsWith("docs/next/"))) return false;
  if (![...released.keys()].some((path) => path.startsWith("docs/stable/"))) return false;
  const paths = new Set(
    [...before.keys(), ...current.keys()].filter((path) => path.startsWith("docs/next/")),
  );
  return [...paths].every(
    (path) =>
      before.get(path)?.oid === current.get(path)?.oid &&
      before.get(path)?.mode === current.get(path)?.mode,
  );
}

/** Seed the first preview only when main has no independently authored sources. */
function seedPreviewSources(
  root: string,
  main: string,
  base: string,
  mainRegistry: Registry,
  releaseRegistry: Registry,
): boolean {
  return (
    !mainRegistry.next &&
    releaseRegistry.next !== undefined &&
    !git(root, "ls-tree", "-r", "--name-only", main, "--", "docs/next/") &&
    !git(root, "ls-tree", "-r", "--name-only", base, "--", "docs/next/")
  );
}

/** Preserve notes changed on main while applying consumed release notes. */
function reconcileNotes(root: string, base: string, release: string, main: string): void {
  const baseEntries = entries(root, base);
  const releaseEntries = entries(root, release);
  const mainEntries = entries(root, main);
  const notePaths = new Set(
    [...baseEntries.keys(), ...releaseEntries.keys()].filter((path) => changesetPath.test(path)),
  );
  for (const path of notePaths) {
    const before = baseEntries.get(path);
    const after = releaseEntries.get(path);
    const current = mainEntries.get(path);
    if (shouldStageNote(before, after, current)) {
      stage(root, path, after);
    }
  }
}

/** Stage a note only when main has not changed the base entry. */
function shouldStageNote(
  before: Entry | undefined,
  after: Entry | undefined,
  current: Entry | undefined,
): boolean {
  return (
    before?.oid !== after?.oid && before?.oid === current?.oid && before?.mode === current?.mode
  );
}

/** Format generated JSONC with the trusted caller's configuration before sealing its bytes. */
function formatRegistry(registry: Registry): string {
  return execFileSync("vp", ["fmt", "--stdin-filepath", registryPath], {
    cwd: resolve(import.meta.dirname, "../.."),
    input: `// Release-managed file. Do not edit manually; the release hook updates this registry.\n${JSON.stringify(registry, null, 2)}\n`,
    encoding: "utf8",
  });
}

/** Integrate source against its common ancestor without consuming newer main notes. */
function integratePublishedSource(
  root: string,
  main: string,
  base: string,
  release: string,
  proof: { publication: PublicationIdentity; integrateSource?: boolean } | undefined,
): { sourceBase?: string; notesCurrent: string } {
  if (!proof?.integrateSource) return { notesCurrent: main };
  const { publication } = proof;
  if (!publication.completed || publication.source !== release) {
    throw new Error("Source integration requires the exact completed publication.");
  }
  const mergeBases = git(root, "merge-base", "--all", main, base).split("\n");
  if (mergeBases.length !== 1) throw new Error("Source integration requires one merge base.");
  const sourceBase = mergeBases[0];
  applyPatch(
    root,
    diff(root, sourceBase, base, [
      ".",
      ":(exclude).changeset/*.md",
      ":(exclude).changeset/pre/*.md",
      `:(exclude)${registryPath}`,
    ]),
  );
  reconcileNotes(root, sourceBase, base, main);
  return { sourceBase, notesCurrent: git(root, "write-tree") };
}

/** Apply generated release files while preserving independent main previews. */
function applyReleaseOutput(root: string, main: string, base: string, version: string): Registry {
  const registry = (ref: string): Registry =>
    parseDocsVersions(
      execFileSync("git", ["show", `${ref}:${registryPath}`], { cwd: root, encoding: "utf8" }),
    );
  const mainRegistry = registry(main);
  const releaseRegistry = registry(version);
  const merged = mergeReleaseRegistry(mainRegistry, releaseRegistry, registry(base));
  const retirePreview =
    merged.next === undefined && consumedPreviewSources(root, main, base, version);
  const seedPreview = seedPreviewSources(root, main, base, mainRegistry, releaseRegistry);
  const excluded = [
    ".",
    ":(exclude).changeset/*.md",
    ":(exclude).changeset/pre/*.md",
    `:(exclude)${registryPath}`,
    ...(retirePreview || seedPreview ? [] : [":(exclude)docs/next/**"]),
  ];
  applyPatch(root, diff(root, base, version, excluded));
  return merged;
}

/** Reconcile the proven version commit and optionally its published source ancestry. */
export function prepareReconciliation(
  root: string,
  main: string,
  base: string,
  release: string,
  hotfixes: Array<{ parent: string; commit: string; paths: string[] }>,
  directory: string,
  proof?: {
    versionMerge: string;
    publication: PublicationIdentity;
    integrateSource?: boolean;
  },
): { tree: string; hash: string } {
  const version = proof?.versionMerge ?? release;
  if (git(root, "rev-parse", "HEAD") !== main || git(root, "status", "--porcelain")) {
    throw new Error("Reconciliation requires a clean exact-main checkout.");
  }
  const source = integratePublishedSource(root, main, base, release, proof);
  for (const hotfix of hotfixes) {
    applyPatch(root, diff(root, hotfix.parent, hotfix.commit, hotfixSourcePaths(hotfix.paths)));
  }
  const releasePaths = git(root, "diff", "--no-renames", "--name-only", "-z", base, version)
    .split("\0")
    .filter(Boolean);
  const unexpected = releasePaths.filter((path) => !managedReleasePath(path));
  if (unexpected.length > 0) throw new Error(`Unexpected version output: ${unexpected.join(", ")}`);
  const merged = applyReleaseOutput(root, main, base, version);
  reconcileNotes(root, base, version, source.notesCurrent);
  const contents = formatRegistry(merged);
  const blob = execFileSync("git", ["hash-object", "-w", "--stdin"], {
    cwd: root,
    input: contents,
    encoding: "utf8",
  }).trim();
  stage(root, registryPath, { mode: "100644", oid: blob });
  const tree = git(root, "write-tree");
  if (tree === git(root, "rev-parse", `${main}^{tree}`)) {
    throw new Error("No release bookkeeping to reconcile.");
  }
  const patch = diff(root, main, tree, ["."]);
  const hash = createHash("sha256").update(patch).digest("hex");
  mkdirSync(directory, { recursive: true });
  writeFileSync(join(directory, "sync.patch"), patch, { flag: "wx" });
  writeFileSync(
    join(directory, "sync.json"),
    JSON.stringify({
      main,
      base,
      release,
      tree,
      hash,
      ...(proof && { publication: proof.publication }),
      ...(source.sourceBase && { integrateSource: true, sourceBase: source.sourceBase }),
    }),
    {
      flag: "wx",
    },
  );
  return { tree, hash };
}
