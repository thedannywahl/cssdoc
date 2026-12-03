import { execFileSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

import { afterEach, expect, test, vi } from "vite-plus/test";

import { parseDocsVersions } from "../docs/.vitepress/versions/version-registry.ts";
import { refreshCurrentDocs, syncDocsVersion } from "./sync-docs-version.mts";

vi.mock(import("node:child_process"), () => ({
  execFileSync: vi.fn((_command, args) =>
    args[0] === "tag" || args[0] === "ls-remote" ? "" : "commit-id\n",
  ),
}));
vi.mock(import("node:fs"), async (importOriginal) => {
  const original = await importOriginal();
  return {
    ...original,
    writeFileSync: vi.fn(original.writeFileSync),
    renameSync: vi.fn(original.renameSync),
  };
});

vi.mock(import("../docs/scripts/snapshot-release.mts"), () => ({
  snapshotDocs: vi.fn((_root, output) => {
    mkdirSync(join(output, "reference"), { recursive: true });
    writeFileSync(join(output, "reference/index.md"), "# Frozen API\n");
    writeFileSync(join(output, "index.md"), "# Frozen current\n");
    return Promise.resolve();
  }),
  snapshotRelease: vi.fn((_root, target, _release, output) => {
    mkdirSync(join(target, "playground/dist"), { recursive: true });
    writeFileSync(join(target, "playground/dist/playground.js"), "export default {};\n");
    mkdirSync(join(output, "reference"), { recursive: true });
    writeFileSync(join(output, "reference/index.md"), "# Frozen API\n");
    writeFileSync(join(output, "index.md"), "# Frozen current\n");
    return Promise.resolve();
  }),
}));

const directories = [];
afterEach(() => {
  vi.clearAllMocks();
  for (const directory of directories.splice(0)) {
    rmSync(directory, { recursive: true, force: true });
  }
});

function fixture() {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-docs-release-"));
  directories.push(root);
  const registry = join(root, "docs/.vitepress/versions/versions.jsonc");
  const schema = join(root, "packages/config/cssdoc.schema.json");
  mkdirSync(dirname(registry), { recursive: true });
  mkdirSync(dirname(schema), { recursive: true });
  mkdirSync(join(root, "docs/current"));
  mkdirSync(join(root, "docs/next"));
  writeFileSync(join(root, "docs/current/index.md"), "# Existing current\n");
  writeFileSync(join(root, "docs/next/index.md"), "# Working preview\n");
  writeFileSync(schema, '{"$schema":"http://json-schema.org/draft-07/schema#","type":"object"}\n');
  writeFileSync(
    registry,
    "// Release-managed file. Do not edit manually.\n" +
      JSON.stringify({
        latest: "0.20",
        versions: {
          "0.20": { release: "0.20.1", path: "current", label: "0.20", runtime: "0.20" },
        },
      }),
  );
  return { root, registry, schema };
}

test("captures every exact prerelease schema and promotes a frozen stable snapshot", async () => {
  const { root, registry, schema } = fixture();
  await syncDocsVersion(root, "1.0.0-beta.1");
  expect(parseDocsVersions(readFileSync(registry, "utf8")).versions["1.0.0"].path).toBe("next");
  expect(readFileSync(join(root, "docs/current/index.md"), "utf8")).toBe("# Existing current\n");
  const first = readFileSync(
    join(root, "docs/releases/1.0.0-beta.1/snapshot/cssdoc.schema.json"),
    "utf8",
  );
  writeFileSync(schema, `${first.trimEnd().slice(0, -1)},"title":"Updated"}\n`);
  await syncDocsVersion(root, "1.0.0-beta.2");
  await syncDocsVersion(root, "1.0.0");
  const content = readFileSync(registry, "utf8");
  expect(content).toMatch(/^\/\/ Release-managed file\. Do not edit manually;/);
  const state = parseDocsVersions(content);
  expect(state.latest).toBe("1.0");
  expect(state.next).toBeUndefined();
  expect(state.versions["0.20"].path).toBe("archive/0.20");
  expect(state.versions["1.0"].path).toBe("current");
  expect(readFileSync(join(root, "docs/archive/0.20/index.md"), "utf8")).toBe(
    "# Existing current\n",
  );
  expect(readFileSync(join(root, "docs/current/index.md"), "utf8")).toBe("# Frozen current\n");
  expect(readFileSync(join(root, "docs/next/index.md"), "utf8")).toBe("# Working preview\n");
  expect(
    readFileSync(join(root, "docs/releases/1.0.0-beta.1/snapshot/cssdoc.schema.json"), "utf8"),
  ).toBe(first);
  expect(readFileSync(join(root, "docs/current/reference/index.md"), "utf8")).toBe(
    "# Frozen API\n",
  );
  expect(existsSync(join(root, "docs/releases/1.0.0/docs"))).toBe(false);
  expect(existsSync(join(root, "docs/releases/1.0.0/playground/dist/playground.js"))).toBe(true);
  await syncDocsVersion(root, "1.0.0", undefined, true);
});

test("rejects schema replacement and leaves the release registry unchanged", async () => {
  const { root, registry, schema } = fixture();
  await syncDocsVersion(root, "1.0.0-beta.1");
  const before = readFileSync(registry, "utf8");
  writeFileSync(schema, "{}\n");
  await expect(syncDocsVersion(root, "1.0.0-beta.1", undefined, true)).rejects.toThrow(
    "Refusing to overwrite",
  );
  expect(readFileSync(registry, "utf8")).toBe(before);
});

test("resuming requires the same prepared release tag at HEAD", async () => {
  const { root, registry } = fixture();
  await syncDocsVersion(root, "1.0.0-beta.1");
  const before = readFileSync(registry, "utf8");
  vi.mocked(execFileSync).mockReturnValueOnce("v1.0.0-beta.1\n");
  await expect(syncDocsVersion(root, "1.0.0-beta.1")).rejects.toThrow("already exists");
  vi.mocked(execFileSync).mockReturnValueOnce("head\n").mockReturnValueOnce("other\n");
  await expect(syncDocsVersion(root, "1.0.0-beta.1", undefined, true)).rejects.toThrow(
    "doesn't point to HEAD",
  );
  await expect(syncDocsVersion(root, "1.0.0-beta.1", "other", true)).rejects.toThrow(
    "unprepared release",
  );
  vi.mocked(execFileSync)
    .mockReturnValueOnce("head\n")
    .mockImplementationOnce(() => {
      throw new Error("missing release tag");
    });
  await expect(syncDocsVersion(root, "1.0.0-beta.1", undefined, true)).rejects.toThrow(
    "missing release tag",
  );
  expect(readFileSync(registry, "utf8")).toBe(before);
});

test("cuts the untagged preview from the committed registry and refreshes its stale snapshots", async () => {
  const { root, registry, schema } = fixture();
  const committed = readFileSync(
    new URL("../docs/.vitepress/versions/versions.jsonc", import.meta.url),
    "utf8",
  );
  writeFileSync(registry, committed);
  const snapshot = join(root, "docs/releases/1.0.0-beta.1/snapshot");
  mkdirSync(snapshot, { recursive: true });
  writeFileSync(join(snapshot, "cssdoc.schema.json"), '{"stale":true}\n');
  writeFileSync(join(snapshot, "model.schema.json"), '{"stale":true}\n');
  writeFileSync(join(snapshot, "other.txt"), "preserve\n");

  await syncDocsVersion(root, "1.0.0-beta.1");

  expect(readFileSync(join(snapshot, "cssdoc.schema.json"), "utf8")).toBe(
    readFileSync(schema, "utf8"),
  );
  expect(JSON.parse(readFileSync(join(snapshot, "model.schema.json"), "utf8"))).not.toEqual({
    stale: true,
  });
  expect(readFileSync(join(snapshot, "other.txt"), "utf8")).toBe("preserve\n");
  expect(parseDocsVersions(readFileSync(registry, "utf8"))).toEqual(parseDocsVersions(committed));
});

test("refuses to refresh an already tagged preview or change its npm channel", async () => {
  const { root, registry, schema } = fixture();
  await syncDocsVersion(root, "1.0.0-beta.1");
  const before = readFileSync(registry, "utf8");
  const snapshot = join(root, "docs/releases/1.0.0-beta.1/snapshot/cssdoc.schema.json");
  const original = readFileSync(snapshot, "utf8");
  writeFileSync(schema, '{"changed":true}\n');

  vi.mocked(execFileSync).mockReturnValueOnce("").mockReturnValueOnce("remote-tag\n");
  await expect(syncDocsVersion(root, "1.0.0-beta.1")).rejects.toThrow("already exists");
  await expect(syncDocsVersion(root, "1.0.0-beta.1", "other")).rejects.toThrow(
    "Invalid prepared preview",
  );
  expect(readFileSync(snapshot, "utf8")).toBe(original);
  expect(readFileSync(registry, "utf8")).toBe(before);
});

test("doesn't change a preview when its remote tag cannot be checked", async () => {
  const { root, registry } = fixture();
  await syncDocsVersion(root, "1.0.0-beta.1");
  const before = readFileSync(registry, "utf8");
  vi.mocked(execFileSync)
    .mockReturnValueOnce("")
    .mockImplementationOnce(() => {
      throw new Error("remote unavailable");
    });
  await expect(syncDocsVersion(root, "1.0.0-beta.1")).rejects.toThrow("remote unavailable");
  expect(readFileSync(registry, "utf8")).toBe(before);
});

test("restores the preview snapshot when replacement fails", async () => {
  const { root, registry, schema } = fixture();
  await syncDocsVersion(root, "1.0.0-beta.1");
  const before = readFileSync(registry, "utf8");
  const snapshot = join(root, "docs/releases/1.0.0-beta.1/snapshot/cssdoc.schema.json");
  const original = readFileSync(snapshot, "utf8");
  writeFileSync(schema, '{"changed":true}\n');
  const actualRename = vi.mocked(renameSync).getMockImplementation();
  vi.mocked(renameSync)
    .mockImplementationOnce(actualRename)
    .mockImplementationOnce(() => {
      throw new Error("replacement failed");
    });
  await expect(syncDocsVersion(root, "1.0.0-beta.1")).rejects.toThrow("replacement failed");
  expect(readFileSync(snapshot, "utf8")).toBe(original);
  expect(readFileSync(registry, "utf8")).toBe(before);
});

test("rejects malformed JSONC without accepting partial data or writing snapshots", async () => {
  const { root, registry } = fixture();
  const malformed = `${readFileSync(registry, "utf8")}\ninvalid`;
  writeFileSync(registry, malformed);
  await expect(syncDocsVersion(root, "1.0.0-beta.1")).rejects.toThrow("Invalid versions.jsonc");
  expect(readFileSync(registry, "utf8")).toBe(malformed);
  expect(existsSync(join(root, "docs/releases"))).toBe(false);
});

test("failed stable snapshots don't promote docs or leave partial artifacts", async () => {
  const { snapshotRelease } = await import("../docs/scripts/snapshot-release.mts");
  const { root, registry } = fixture();
  const before = readFileSync(registry, "utf8");
  snapshotRelease.mockRejectedValueOnce(new Error("snapshot build failed"));
  await expect(syncDocsVersion(root, "1.0.0")).rejects.toThrow("snapshot build failed");
  expect(readFileSync(registry, "utf8")).toBe(before);
  expect(existsSync(join(root, "docs/releases/1.0.0"))).toBe(false);
  expect(readFileSync(join(root, "docs/current/index.md"), "utf8")).toBe("# Existing current\n");
});

test("stable patches replace current without archiving its line or changing preview sources", async () => {
  const { root, registry } = fixture();
  await syncDocsVersion(root, "0.20.2");
  expect(parseDocsVersions(readFileSync(registry, "utf8")).versions["0.20"].path).toBe("current");
  expect(existsSync(join(root, "docs/archive/0.20"))).toBe(false);
  expect(existsSync(join(root, "docs/releases/1.0.0"))).toBe(false);
  expect(readFileSync(join(root, "docs/current/index.md"), "utf8")).toBe("# Frozen current\n");
  expect(readFileSync(join(root, "docs/next/index.md"), "utf8")).toBe("# Working preview\n");
});

test("refreshes current docs only on its clean release branch without changing artifacts", async () => {
  const { root, registry } = fixture();
  const before = readFileSync(registry, "utf8");
  vi.mocked(execFileSync).mockReturnValueOnce("release/0.20\n").mockReturnValueOnce("");
  await refreshCurrentDocs(root);
  expect(readFileSync(join(root, "docs/current/index.md"), "utf8")).toBe("# Frozen current\n");
  expect(readFileSync(registry, "utf8")).toBe(before);
  expect(existsSync(join(root, "docs/releases"))).toBe(false);
  expect(existsSync(join(root, "docs/archive/0.20"))).toBe(false);
});

test("rejects a docs refresh on the wrong branch or with current edits", async () => {
  const { root } = fixture();
  vi.mocked(execFileSync).mockReturnValueOnce("main\n");
  await expect(refreshCurrentDocs(root)).rejects.toThrow("release/0.20");
  vi.mocked(execFileSync)
    .mockReturnValueOnce("release/0.20\n")
    .mockReturnValueOnce(" M docs/current/index.md\n");
  await expect(refreshCurrentDocs(root)).rejects.toThrow("before refreshing");
  expect(readFileSync(join(root, "docs/current/index.md"), "utf8")).toBe("# Existing current\n");
});

test("keeps current docs when a docs-only snapshot fails", async () => {
  const { root } = fixture();
  const { snapshotDocs } = await import("../docs/scripts/snapshot-release.mts");
  vi.mocked(execFileSync).mockReturnValueOnce("release/0.20\n").mockReturnValueOnce("");
  snapshotDocs.mockRejectedValueOnce(new Error("snapshot failed"));
  await expect(refreshCurrentDocs(root)).rejects.toThrow("snapshot failed");
  expect(readFileSync(join(root, "docs/current/index.md"), "utf8")).toBe("# Existing current\n");
});

test("stable patches retain a newer preview and can resume the stable release", async () => {
  const { root, registry } = fixture();
  await syncDocsVersion(root, "1.0.0-beta.1");
  const preview = parseDocsVersions(readFileSync(registry, "utf8"));
  await syncDocsVersion(root, "0.20.2");
  const patched = parseDocsVersions(readFileSync(registry, "utf8"));
  expect(patched.versions[patched.next]).toEqual(preview.versions[preview.next]);
  expect(patched.versions[patched.latest].release).toBe("0.20.2");
  expect(readFileSync(join(root, "docs/current/index.md"), "utf8")).toBe("# Frozen current\n");
  expect(readFileSync(join(root, "docs/next/index.md"), "utf8")).toBe("# Working preview\n");
  expect(existsSync(join(root, "docs/releases/0.20.2/playground/dist/playground.js"))).toBe(true);
  await syncDocsVersion(root, "0.20.2", undefined, true);
});

test("promotion refuses to overwrite an existing archive", async () => {
  const { root, registry } = fixture();
  const before = readFileSync(registry, "utf8");
  mkdirSync(join(root, "docs/archive/0.20"), { recursive: true });
  writeFileSync(join(root, "docs/archive/0.20/index.md"), "# Retained archive\n");
  await expect(syncDocsVersion(root, "1.0.0")).rejects.toThrow("Refusing to overwrite archive");
  expect(readFileSync(registry, "utf8")).toBe(before);
  expect(readFileSync(join(root, "docs/current/index.md"), "utf8")).toBe("# Existing current\n");
  expect(readFileSync(join(root, "docs/archive/0.20/index.md"), "utf8")).toBe(
    "# Retained archive\n",
  );
  expect(existsSync(join(root, "docs/releases/1.0.0"))).toBe(false);
  await expect(syncDocsVersion(root, "1.0.0")).rejects.toThrow("Refusing to overwrite archive");
});

test("refuses existing stable artifacts without changing them", async () => {
  const { root, registry } = fixture();
  const before = readFileSync(registry, "utf8");
  const target = join(root, "docs/releases/1.0.0");
  mkdirSync(target, { recursive: true });
  writeFileSync(join(target, "retained.txt"), "keep\n");
  await expect(syncDocsVersion(root, "1.0.0")).rejects.toThrow(
    "Refusing to overwrite stable release artifacts",
  );
  expect(readFileSync(join(target, "retained.txt"), "utf8")).toBe("keep\n");
  expect(readFileSync(registry, "utf8")).toBe(before);
  expect(readFileSync(join(root, "docs/current/index.md"), "utf8")).toBe("# Existing current\n");
});

test("a registry write failure restores the previous current tree and removes the new archive", async () => {
  const { root, registry } = fixture();
  const before = readFileSync(registry, "utf8");
  const original = vi.mocked(writeFileSync).getMockImplementation();
  if (!original) throw new Error("Missing file writer");
  vi.mocked(writeFileSync).mockImplementation((path, ...args) => {
    if (String(path).endsWith("versions.jsonc")) throw new Error("registry write failed");
    original(path, ...args);
  });

  try {
    await expect(syncDocsVersion(root, "1.0.0")).rejects.toThrow("registry write failed");
    expect(readFileSync(registry, "utf8")).toBe(before);
    expect(readFileSync(join(root, "docs/current/index.md"), "utf8")).toBe("# Existing current\n");
    expect(readFileSync(join(root, "docs/next/index.md"), "utf8")).toBe("# Working preview\n");
    expect(existsSync(join(root, "docs/archive/0.20"))).toBe(false);
  } finally {
    vi.mocked(writeFileSync).mockImplementation(original);
  }
});

test("keeps a recoverable current backup if rollback itself fails", async () => {
  const { root, registry } = fixture();
  const before = readFileSync(registry, "utf8");
  const write = vi.mocked(writeFileSync).getMockImplementation();
  const rename = vi.mocked(renameSync).getMockImplementation();
  if (!write || !rename) throw new Error("Missing filesystem operations");
  vi.mocked(writeFileSync).mockImplementation((path, ...args) => {
    if (String(path).endsWith("versions.jsonc")) throw new Error("registry write failed");
    write(path, ...args);
  });
  vi.mocked(renameSync).mockImplementation((from, to) => {
    if (String(from).endsWith("/previous")) throw new Error("restore failed");
    rename(from, to);
  });
  try {
    await expect(syncDocsVersion(root, "1.0.0")).rejects.toThrow("restore failed");
    const retained = readdirSync(join(root, "docs")).filter((name) =>
      name.startsWith(".promotion-"),
    );
    expect(retained).toHaveLength(1);
    expect(readFileSync(join(root, "docs", retained[0], "previous/index.md"), "utf8")).toBe(
      "# Existing current\n",
    );
    expect(readFileSync(registry, "utf8")).toBe(before);
  } finally {
    vi.mocked(writeFileSync).mockImplementation(write);
    vi.mocked(renameSync).mockImplementation(rename);
  }
});
