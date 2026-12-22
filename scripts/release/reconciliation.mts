import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { isDeepStrictEqual } from "node:util";

import { type } from "arktype";

import { parseDocsVersions } from "../../docs/.vitepress/versions/version-registry.ts";
import type { PublicationIdentity } from "./publication-proof.mts";
import { compareReleases } from "./release-version.mts";

/** Git tree entries needed for safe Changeset reconciliation. */
type Entry = { mode: string; oid: string };
/** Workspace manifests carry arbitrary package metadata around a generated version field. */
type JsonRecord = Record<string, unknown>;
/** Documentation version state including author-maintained extra fields. */
type Registry = ReturnType<typeof parseDocsVersions>;
/** The registry is merged separately from generated text patches. */
const registryPath = "docs/.vitepress/versions/versions.jsonc";
/** Version preparation owns only the release channel fields in this generated manifest. */
const releaseChannelPath = "release-channel.json";
/** VS Code extension manifest with its generated language-server version. */
const vscodePackagePath = "servers/vscode/package.json";
/** These Zed files contain a single generated package version alongside authored data. */
const zedVersionPaths = new Set([
  "servers/zed/Cargo.lock",
  "servers/zed/Cargo.toml",
  "servers/zed/extension.toml",
  "servers/zed/src/lib.rs",
]);
/** Release output files whose generated version fields are merged separately. */
const versionOutputPaths = new Set([registryPath, releaseChannelPath, ...zedVersionPaths]);
/** Version section headings in generated package changelogs. */
const changelogHeading = /^## v?(\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?)$/;
/** CRLF line ending, removed only while recognizing generated headings. */
const carriageReturn = /\r$/;
/** TOML version assignments in generated Zed metadata. */
const tomlVersion = /^\s*version\s*=\s*"([^"]+)"\s*$/;
/** Rust extension version constant. */
const rustVersion = /^const VERSION: &str = "([^"]+)";$/;
/** TOML section heading. */
const tomlSection = /^\[[^\]]+\]$/;
/** Package identity and version fields are validated before reconciliation. */
const PackageManifest = type({ name: "string", version: "string.semver" });
/** VS Code's extension manifest also carries the generated language-server version. */
const VscodePackageMetadata = type({ serverVersion: "string.semver" });
/** Published release channel fields copied from the exact version commit. */
const ReleaseChannel = type({
  version: "string.semver",
  npmTag: "string",
  nextVersion: "string.semver",
});
/** SemVer schema shared by generated text version fields. */
const ReleaseVersion = type("string.semver");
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

/** Look up a path in an immutable tree. */
function entryAt(root: string, ref: string, path: string): Entry | undefined {
  return entries(root, ref).get(path);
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

/** Narrow parsed JSON before editing generated version fields. */
function isJsonRecord(value: unknown): value is JsonRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Read a JSON object from an immutable commit. */
function jsonRecord(root: string, ref: string, path: string): JsonRecord {
  const contents: unknown = JSON.parse(
    execFileSync("git", ["show", `${ref}:${path}`], { cwd: root, encoding: "utf8" }),
  );
  if (!isJsonRecord(contents)) throw new Error(`Expected a JSON object in ${ref}:${path}.`);
  return contents;
}

/** Return validated VS Code metadata from its extension manifest. */
function vscodePackageMetadata(manifest: JsonRecord): JsonRecord {
  const metadata = manifest.cssdoc;
  if (!isJsonRecord(metadata)) {
    throw new Error(`Expected cssdoc metadata in ${vscodePackagePath}.`);
  }
  VscodePackageMetadata.assert(metadata);
  return metadata;
}

/** Store generated text as a regular file while preserving the target tree's mode. */
function stageContents(root: string, path: string, entry: Entry, contents: string): void {
  const oid = execFileSync("git", ["hash-object", "-w", "--stdin"], {
    cwd: root,
    input: contents,
    encoding: "utf8",
  }).trim();
  stage(root, path, { mode: entry.mode, oid });
}

/** Compare package manifests without their generated version fields. */
function withoutGeneratedVersions(record: JsonRecord, path: string): JsonRecord {
  const withoutVersion = Object.fromEntries(
    Object.entries(record).filter(([key]) => key !== "version"),
  );
  if (path !== vscodePackagePath) return withoutVersion;
  const metadata = vscodePackageMetadata(withoutVersion);
  return {
    ...withoutVersion,
    cssdoc: Object.fromEntries(Object.entries(metadata).filter(([key]) => key !== "serverVersion")),
  };
}

/** Merge only generated version fields into main's package manifest. */
function mergePackageManifest(
  root: string,
  main: string,
  base: string,
  version: string,
  path: string,
): void {
  const mainEntry = entryAt(root, main, path);
  if (!mainEntry) return;
  const baseManifest = jsonRecord(root, base, path);
  const releaseManifest = jsonRecord(root, version, path);
  const baseIdentity = PackageManifest.assert(baseManifest);
  const releaseIdentity = PackageManifest.assert(releaseManifest);
  if (
    baseIdentity.name !== releaseIdentity.name ||
    !isDeepStrictEqual(
      withoutGeneratedVersions(baseManifest, path),
      withoutGeneratedVersions(releaseManifest, path),
    )
  ) {
    throw new Error(`Unexpected non-version package manifest change: ${path}`);
  }
  const currentManifest = jsonRecord(root, main, path);
  const currentIdentity = PackageManifest.assert(currentManifest);
  if (currentIdentity.name !== releaseIdentity.name) {
    throw new Error(`Package identity changed on main: ${path}`);
  }
  currentManifest.version = releaseIdentity.version;
  if (path === vscodePackagePath) {
    const currentMetadata = vscodePackageMetadata(currentManifest);
    const releaseMetadata = VscodePackageMetadata.assert(releaseManifest.cssdoc);
    currentManifest.cssdoc = {
      ...currentMetadata,
      serverVersion: releaseMetadata.serverVersion,
    };
  }
  stageContents(root, path, mainEntry, `${JSON.stringify(currentManifest, null, 2)}\n`);
}

/** Parse generated version headings while preserving each complete release section. */
function changelogSections(contents: string): { prefix: string; sections: Map<string, string> } {
  const prefix: string[] = [];
  const sections = new Map<string, string>();
  let version: string | undefined;
  let section: string[] = [];
  for (const line of contents.split("\n")) {
    const heading = changelogHeading.exec(line.replace(carriageReturn, ""));
    if (heading) {
      if (version) sections.set(version, section.join("\n").trimEnd());
      version = heading[1];
      section = [line];
    } else if (version) {
      section.push(line);
    } else {
      prefix.push(line);
    }
  }
  if (version) sections.set(version, section.join("\n").trimEnd());
  return { prefix: prefix.join("\n").trimEnd(), sections };
}

/** Combine authored main history with every release section from the published line. */
function mergeChangelog(main: string, release: string, path: string): string {
  const current = changelogSections(main);
  const incoming = changelogSections(release);
  const sections = new Map(current.sections);
  for (const [version, contents] of incoming.sections) {
    const existing = sections.get(version);
    if (existing !== undefined && existing !== contents) {
      throw new Error(
        `Conflicting ${version} changelog sections require manual resolution: ${path}`,
      );
    }
    sections.set(version, contents);
  }
  if (sections.size === 0) throw new Error(`No version sections found in changelog: ${path}`);
  const prefix = current.prefix || incoming.prefix;
  const ordered = [...sections].sort(([left], [right]) => compareReleases(right, left));
  return `${prefix ? `${prefix}\n\n` : ""}${ordered.map(([, contents]) => contents).join("\n\n")}\n`;
}

/** Restrict a TOML file to the requested table, or its root fields. */
function tomlRange(lines: string[], section: string | undefined): { start: number; end: number } {
  if (section === undefined) {
    const end = lines.findIndex((line) => tomlSection.test(line));
    return { start: 0, end: end === -1 ? lines.length : end };
  }
  const start = lines.indexOf(section);
  if (start === -1) return { start: 0, end: 0 };
  const next = lines.findIndex((line, index) => index > start && tomlSection.test(line));
  return { start, end: next === -1 ? lines.length : next };
}

/** Find the one Cargo.lock package record owned by the extension. */
function cargoLockRange(lines: string[]): { start: number; end: number } {
  const nameIndex = lines.indexOf('name = "cssdoc-zed"');
  if (nameIndex === -1) return { start: 0, end: 0 };
  const start = lines.lastIndexOf("[[package]]", nameIndex);
  if (start === -1) return { start: 0, end: 0 };
  const next = lines.indexOf("[[package]]", nameIndex + 1);
  return { start, end: next === -1 ? lines.length : next };
}

/** Select only the lines that can contain the generated version field. */
function zedVersionRange(lines: string[], path: string): { start: number; end: number } {
  switch (path) {
    case "servers/zed/Cargo.toml":
      return tomlRange(lines, "[package]");
    case "servers/zed/extension.toml":
      return tomlRange(lines, undefined);
    case "servers/zed/Cargo.lock":
      return cargoLockRange(lines);
    default:
      return { start: 0, end: lines.length };
  }
}

/** Reconcile one generated version field in the Zed extension metadata. */
function zedVersionField(
  contents: string,
  path: string,
): { version: string; replace: (value: string) => string } {
  const lines = contents.split("\n");
  const { start, end } = zedVersionRange(lines, path);
  const pattern = path === "servers/zed/src/lib.rs" ? rustVersion : tomlVersion;
  const matches: Array<{ index: number; value: string; start: number; end: number }> = [];
  for (let index = start; index < end; index++) {
    const match = pattern.exec(lines[index]);
    if (!match) continue;
    const line = lines[index];
    matches.push({
      index,
      value: match[1],
      start: line.indexOf('"') + 1,
      end: line.lastIndexOf('"'),
    });
  }
  if (matches.length !== 1) throw new Error(`Expected one generated version field in ${path}.`);
  const field = matches[0];
  return {
    version: ReleaseVersion.assert(field.value),
    replace: (value) =>
      lines
        .map((line, index) =>
          index === field.index
            ? `${line.slice(0, field.start)}${value}${line.slice(field.end)}`
            : line,
        )
        .join("\n"),
  };
}

/** Stage a Zed version change without replacing unrelated main-branch edits. */
function mergeZedVersion(
  root: string,
  main: string,
  base: string,
  version: string,
  path: string,
): void {
  const mainEntry = entryAt(root, main, path);
  if (!mainEntry) return;
  const baseField = zedVersionField(
    execFileSync("git", ["show", `${base}:${path}`], { cwd: root, encoding: "utf8" }),
    path,
  );
  const releaseField = zedVersionField(
    execFileSync("git", ["show", `${version}:${path}`], { cwd: root, encoding: "utf8" }),
    path,
  );
  const currentField = zedVersionField(
    execFileSync("git", ["show", `${main}:${path}`], { cwd: root, encoding: "utf8" }),
    path,
  );
  if (baseField.replace("__version__") !== releaseField.replace("__version__")) {
    throw new Error(`Unexpected non-version Zed metadata change: ${path}`);
  }
  stageContents(root, path, mainEntry, currentField.replace(releaseField.version));
}

/** Reconcile the release channel fields without replacing other main metadata. */
function mergeReleaseChannel(root: string, main: string, base: string, version: string): void {
  const mainEntry = entryAt(root, main, releaseChannelPath);
  if (!mainEntry) return;
  const baseChannel = jsonRecord(root, base, releaseChannelPath);
  const releaseChannel = jsonRecord(root, version, releaseChannelPath);
  ReleaseChannel.assert(baseChannel);
  const releaseIdentity = ReleaseChannel.assert(releaseChannel);
  const versionFields = new Set(["version", "npmTag", "nextVersion"]);
  const withoutVersionFields = (record: JsonRecord) =>
    Object.fromEntries(Object.entries(record).filter(([key]) => !versionFields.has(key)));
  if (!isDeepStrictEqual(withoutVersionFields(baseChannel), withoutVersionFields(releaseChannel))) {
    throw new Error("Unexpected non-version release channel change.");
  }
  const currentChannel = jsonRecord(root, main, releaseChannelPath);
  ReleaseChannel.assert(currentChannel);
  currentChannel.version = releaseIdentity.version;
  currentChannel.npmTag = releaseIdentity.npmTag;
  currentChannel.nextVersion = releaseIdentity.nextVersion;
  stageContents(
    root,
    releaseChannelPath,
    mainEntry,
    `${JSON.stringify(currentChannel, null, 2)}\n`,
  );
}

/** Identify package manifests whose generated version is reconciled separately. */
function isPackageManifest(path: string): boolean {
  return path === "package.json" || path.endsWith("/package.json");
}

/** Identify changelogs whose release sections are merged separately. */
function isChangelog(path: string): boolean {
  return path === "CHANGELOG.md" || path.endsWith("/CHANGELOG.md");
}

/** Apply only release-owned generated fields, leaving the rest of main's files intact. */
function mergeChangelogFile(root: string, main: string, version: string, path: string): void {
  const mainEntry = entryAt(root, main, path);
  const releaseEntry = entryAt(root, version, path);
  if (!releaseEntry) throw new Error(`Published release removed a changelog: ${path}`);
  const mainContents = mainEntry
    ? execFileSync("git", ["show", `${main}:${path}`], { cwd: root, encoding: "utf8" })
    : "";
  const releaseContents = execFileSync("git", ["show", `${version}:${path}`], {
    cwd: root,
    encoding: "utf8",
  });
  stageContents(
    root,
    path,
    mainEntry ?? releaseEntry,
    mergeChangelog(mainContents, releaseContents, path),
  );
}

/** Select release paths handled by the ordinary three-way patch. */
function patchableReleasePaths(paths: string[], includePreview: boolean): string[] {
  return paths
    .filter((path) => !versionOutputPaths.has(path))
    .filter((path) => !isPackageManifest(path))
    .filter((path) => !isChangelog(path))
    .filter((path) => !changesetPath.test(path))
    .filter((path) => includePreview || !path.startsWith("docs/next/"));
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
  if (paths.length === 0) return Buffer.alloc(0);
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
function applyReleaseOutput(
  root: string,
  main: string,
  base: string,
  version: string,
  releasePaths: string[],
): Registry {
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
  const patchPaths = patchableReleasePaths(releasePaths, retirePreview || seedPreview);
  applyPatch(root, diff(root, base, version, patchPaths));
  for (const manifestPath of releasePaths.filter((path) => isPackageManifest(path))) {
    mergePackageManifest(root, main, base, version, manifestPath);
  }
  for (const changelogPath of releasePaths.filter((path) => isChangelog(path))) {
    mergeChangelogFile(root, main, version, changelogPath);
  }
  if (releasePaths.includes(releaseChannelPath)) {
    mergeReleaseChannel(root, main, base, version);
  }
  for (const releasePath of releasePaths.filter((path) => zedVersionPaths.has(path))) {
    mergeZedVersion(root, main, base, version, releasePath);
  }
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
  const merged = applyReleaseOutput(root, main, base, version, releasePaths);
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
