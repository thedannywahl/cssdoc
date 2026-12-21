import { execFileSync } from "node:child_process";
import type * as ChildProcess from "node:child_process";
import type { ExecFileSyncOptions } from "node:child_process";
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
import { fileURLToPath } from "node:url";

import { type } from "arktype";
import { afterEach, expect, test, vi } from "vite-plus/test";

import { parseDocsVersions } from "../../docs/.vitepress/versions/version-registry.ts";
import { restoreArchivedPlayground } from "../../docs/scripts/retire-archived-playground.mts";
import type { snapshotDocs, snapshotRelease } from "../../docs/scripts/snapshot-release.mts";
import { checkDocsSnapshots } from "./check-docs-snapshots.mts";
import { hashSnapshotFiles, readSnapshotTree } from "./docs-snapshot-hash.mts";
import { checkPreparedRelease, refreshCurrentDocs, syncDocsVersion } from "./sync-docs-version.mts";

vi.mock(import("node:child_process"), async (importOriginal) => {
  const original = { ...(await importOriginal()) };
  const run = original.execFileSync;
  const mocked = vi.fn<
    (command: string, args?: readonly string[], options?: ExecFileSyncOptions) => string | Buffer
  >((command: string, args: readonly string[] = [], options?: ExecFileSyncOptions) => {
    if (args[0] === "fmt") {
      // Fixture roots aren't Vite workspaces; use the formatter's owning workspace.
      return run(command, args, {
        ...options,
        cwd: fileURLToPath(new URL("../../", import.meta.url)),
      });
    }
    return args[0] === "tag" || args[0] === "ls-remote" ? "" : "commit-id\n";
  });
  Object.defineProperty(original, "execFileSync", { value: mocked });
  return original;
});
vi.mock(import("node:fs"), async (importOriginal) => {
  const original = await importOriginal();
  return {
    ...original,
    writeFileSync: vi.fn<typeof writeFileSync>(original.writeFileSync),
    renameSync: vi.fn<typeof renameSync>(original.renameSync),
  };
});

vi.mock(import("../../docs/scripts/retire-archived-playground.mts"), async (importOriginal) => {
  const original = await importOriginal();
  return {
    ...original,
    restoreArchivedPlayground: vi.fn<typeof restoreArchivedPlayground>(
      original.restoreArchivedPlayground,
    ),
  };
});

vi.mock(import("../../docs/scripts/snapshot-release.mts"), () => ({
  snapshotDocs: vi.fn<typeof snapshotDocs>((_root, output) => {
    mkdirSync(join(output, "reference"), { recursive: true });
    writeFileSync(join(output, "reference/index.md"), "# Frozen API\n");
    writeFileSync(join(output, "index.md"), "# Frozen current\n");
    return Promise.resolve();
  }),
  snapshotRelease: vi.fn<typeof snapshotRelease>((_root, target, _release, output) => {
    mkdirSync(join(target, "playground/dist"), { recursive: true });
    writeFileSync(join(target, "playground/dist/playground.js"), "export default {};\n");
    mkdirSync(join(output, "reference"), { recursive: true });
    writeFileSync(join(output, "reference/index.md"), "# Frozen API\n");
    writeFileSync(join(output, "index.md"), "# Frozen current\n");
    return Promise.resolve();
  }),
}));

const directories: string[] = [];
const Provenance = type({ hash: "string", source: "string" });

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
  mkdirSync(join(root, "docs/stable"));
  writeFileSync(join(root, "docs/current/index.md"), "# Existing current\n");
  writeFileSync(join(root, "docs/next/index.md"), "# Working preview\n");
  writeFileSync(join(root, "docs/stable/index.md"), "# Stable sources\n");
  writeFileSync(schema, '{"$schema":"http://json-schema.org/draft-07/schema#","type":"object"}\n');
  writeFileSync(
    join(root, "packages/config/cssdocignore.schema.json"),
    '{"$schema":"http://json-schema.org/draft-07/schema#","type":"string"}\n',
  );
  writeFileSync(
    registry,
    "// Release-managed file. Do not edit manually.\n" +
      JSON.stringify({
        latest: "0.20",
        versions: {
          "0.20": { release: "0.20.1", label: "0.20" },
        },
      }),
  );
  return { root, registry, schema };
}

function addLegacyPlayground(root: string) {
  const current = join(root, "docs/current");
  mkdirSync(join(current, "guide"), { recursive: true });
  const files = {
    "index.md": "---\nhero:\n  actions:\n    - text: Try it\n      link: /guide/playground\n---\n",
    "guide/introduction.md":
      "[Document your first component](/guide/getting-started) or [try the Playground](/guide/playground).\n",
    "guide/getting-started.md": "[Try the Playground](/guide/playground).\n",
    "guide/playground.md": "# Playground\n",
  };
  for (const [file, content] of Object.entries(files)) {
    writeFileSync(join(current, file), content);
  }
}

test("writes a preview registry that passes the workspace formatter unchanged", async () => {
  const { root, registry } = fixture();

  await syncDocsVersion(root, "1.0.0-rc.1");

  const content = readFileSync(registry, "utf8");

  expect(content).toBe(
    execFileSync("vp", ["fmt", "--stdin-filepath", registry], {
      cwd: root,
      input: content,
      encoding: "utf8",
    }),
  );
  expect(content).toContain("// Release-managed file.");
  expect(parseDocsVersions(content).versions.next.release).toBe("1.0.0-rc.1");
});

test("leaves the registry and snapshots untouched if formatting fails", async () => {
  const { root, registry } = fixture();
  const before = readFileSync(registry, "utf8");
  const original = vi.mocked(execFileSync).getMockImplementation();
  if (!original) throw new Error("Missing command runner");
  vi.mocked(execFileSync).mockImplementation((command, args, options) => {
    if (args?.[0] === "fmt") throw new Error("formatter failed");
    return original(command, args, options);
  });
  try {
    await expect(syncDocsVersion(root, "1.0.0-rc.1")).rejects.toThrow("formatter failed");
    expect(readFileSync(registry, "utf8")).toBe(before);
    expect(existsSync(join(root, "docs/releases/1.0.0-rc.1"))).toBe(false);
  } finally {
    vi.mocked(execFileSync).mockImplementation(original);
  }
});

test("retains the 0.20 playground for previews and removes it when archiving", async () => {
  const { root } = fixture();
  addLegacyPlayground(root);
  const current = join(root, "docs/current");
  const originalIndex = readFileSync(join(current, "index.md"), "utf8");
  await syncDocsVersion(root, "1.0.0-beta.1");

  expect(readFileSync(join(current, "index.md"), "utf8")).toBe(originalIndex);
  expect(existsSync(join(current, "guide/playground.md"))).toBe(true);

  await syncDocsVersion(root, "1.0.0");
  const archive = join(root, "docs/archive/0.20");

  expect(existsSync(join(archive, "guide/playground.md"))).toBe(false);

  for (const file of ["index.md", "guide/introduction.md", "guide/getting-started.md"]) {
    expect(readFileSync(join(archive, file), "utf8")).not.toContain("/guide/playground");
  }

  expect(readFileSync(join(archive, "guide/introduction.md"), "utf8")).toContain(
    "[Document your first component](/guide/getting-started).",
  );
  expect(readFileSync(join(current, "index.md"), "utf8")).toBe("# Frozen current\n");
});

test("restores the 0.20 playground and links when promotion fails after archiving", async () => {
  const { root, registry } = fixture();
  addLegacyPlayground(root);
  const current = join(root, "docs/current");
  const files = [
    "index.md",
    "guide/introduction.md",
    "guide/getting-started.md",
    "guide/playground.md",
  ];
  const originals = files.map((file) => readFileSync(join(current, file), "utf8"));
  const originalWrite = vi.mocked(writeFileSync).getMockImplementation();
  if (!originalWrite) throw new Error("Missing file writer");
  vi.mocked(writeFileSync).mockImplementation((path, ...args) => {
    if (String(path).endsWith("versions.jsonc")) throw new Error("registry write failed");
    originalWrite(path, ...args);
  });
  try {
    await expect(syncDocsVersion(root, "1.0.0")).rejects.toThrow("registry write failed");
    expect(files.map((file) => readFileSync(join(current, file), "utf8"))).toEqual(originals);
    expect(existsSync(join(root, "docs/archive/0.20"))).toBe(false);
    expect(parseDocsVersions(readFileSync(registry, "utf8")).latest).toBe("0.20");
  } finally {
    vi.mocked(writeFileSync).mockImplementation(originalWrite);
  }
});

test("retires a later archive's playground, navigation, and Markdown links", async () => {
  const { root, registry } = fixture();
  writeFileSync(
    registry,
    JSON.stringify({
      latest: "1.0",
      versions: { "1.0": { release: "1.0.0", label: "1.0" } },
    }),
  );
  const current = join(root, "docs/current");
  mkdirSync(join(current, "guide"), { recursive: true });
  mkdirSync(join(current, "snapshot"), { recursive: true });
  writeFileSync(join(current, "playground.md"), "# Playground\n");
  writeFileSync(
    join(current, "index.md"),
    [
      "---",
      "hero:",
      "  actions:",
      "    - text: Guides",
      "      link: /guide/",
      "    - text: Try it",
      "      link: /playground",
      "---",
      "See [guides](/guide/) or [try it](/playground).",
      "",
      "```md",
      "[example](/playground)",
      "```",
      "",
    ].join("\n"),
  );
  writeFileSync(
    join(current, "guide/index.md"),
    [
      "[Try it](../playground#example)",
      "[HTML](../playground.html?example=1)",
      "[Markdown](../playground.md)",
      "[Folder](../playground/)",
      "[External](https://example.test/playground.html)",
      "",
    ].join("\n"),
  );
  writeFileSync(
    join(current, "snapshot/sidebar.json"),
    JSON.stringify({
      "/": [
        { text: "Guide", link: "/guide/" },
        { text: "Playground", link: "/playground" },
      ],
    }),
  );
  await syncDocsVersion(root, "1.1.0");
  const archive = join(root, "docs/archive/1.0");
  const home = readFileSync(join(archive, "index.md"), "utf8");

  expect(existsSync(join(archive, "playground.md"))).toBe(false);
  expect(home).toContain("link: /guide/");
  expect(home).not.toContain("link: /playground");
  expect(home).toContain("See [guides](/guide/).");
  expect(home).toContain("[example](/playground)");
  expect(readFileSync(join(archive, "guide/index.md"), "utf8")).toContain(
    "[External](https://example.test/playground.html)",
  );
  expect(readFileSync(join(archive, "guide/index.md"), "utf8")).not.toContain("../playground");
  expect(JSON.parse(readFileSync(join(archive, "snapshot/sidebar.json"), "utf8"))).toEqual({
    "/": [{ text: "Guide", link: "/guide/" }],
  });
});

test("removes reference links and CRLF frontmatter actions without changing code examples", async () => {
  const { root } = fixture();
  const current = join(root, "docs/current");
  writeFileSync(
    join(current, "guide-playground.md"),
    "See [play][try].\r\n\r\n[try]: /0.20/guide/playground\r\n",
  );
  writeFileSync(
    join(current, "index.md"),
    "---\r\nhero:\r\n  actions:\r\n    - text: Try\r\n      link: /guide/playground\r\n    - text: Guide\r\n      link: /guide/\r\n---\r\n\r\n`[try](/guide/playground)`\r\n",
  );
  await syncDocsVersion(root, "1.0.0");
  const archive = join(root, "docs/archive/0.20");

  expect(readFileSync(join(archive, "guide-playground.md"), "utf8")).toBe("See .\r\n\r\n\r\n");

  const home = readFileSync(join(archive, "index.md"), "utf8");

  expect(home).not.toContain("link: /guide/playground");
  expect(home).toContain("    - text: Guide\r\n      link: /guide/\r\n");
  expect(home).toContain("`[try](/guide/playground)`");
});

test.each(['<a href="/guide/playground">Try it</a>\n', "![try](/guide/playground)\n"])(
  "rejects unsupported playground links without changing current docs: %s",
  async (content) => {
    const { root, registry } = fixture();
    const current = join(root, "docs/current");
    writeFileSync(join(current, "index.md"), content);

    await expect(syncDocsVersion(root, "1.0.0")).rejects.toThrow("Unsupported");
    expect(readFileSync(join(current, "index.md"), "utf8")).toBe(content);
    expect(existsSync(join(root, "docs/archive/0.20"))).toBe(false);
    expect(parseDocsVersions(readFileSync(registry, "utf8")).latest).toBe("0.20");
  },
);

test("restores originals if writing a cleaned archive file fails", async () => {
  const { root, registry } = fixture();
  addLegacyPlayground(root);
  const current = join(root, "docs/current");
  const originalIndex = readFileSync(join(current, "index.md"), "utf8");
  const originalWrite = vi.mocked(writeFileSync).getMockImplementation();
  if (!originalWrite) throw new Error("Missing file writer");
  vi.mocked(writeFileSync).mockImplementation((path, ...args) => {
    if (String(path) === join(root, "docs/archive/0.20/index.md")) {
      throw new Error("archive write failed");
    }
    originalWrite(path, ...args);
  });
  try {
    await expect(syncDocsVersion(root, "1.0.0")).rejects.toThrow("archive write failed");
    expect(readFileSync(join(current, "index.md"), "utf8")).toBe(originalIndex);
    expect(existsSync(join(current, "guide/playground.md"))).toBe(true);
    expect(existsSync(join(root, "docs/archive/0.20"))).toBe(false);
    expect(parseDocsVersions(readFileSync(registry, "utf8")).latest).toBe("0.20");
  } finally {
    vi.mocked(writeFileSync).mockImplementation(originalWrite);
  }
});

test("captures every exact prerelease schema and promotes a frozen stable snapshot", async () => {
  const { root, registry, schema } = fixture();
  await syncDocsVersion(root, "1.0.0-beta.1");

  expect(parseDocsVersions(readFileSync(registry, "utf8")).next).toBe("next");
  expect(readFileSync(join(root, "docs/current/index.md"), "utf8")).toBe("# Existing current\n");

  const first = readFileSync(
    join(root, "docs/releases/1.0.0-beta.1/snapshot/cssdoc.schema.json"),
    "utf8",
  );

  expect(
    readFileSync(
      join(root, "docs/releases/1.0.0-beta.1/snapshot/cssdocignore.schema.json"),
      "utf8",
    ),
  ).toBe(readFileSync(join(root, "packages/config/cssdocignore.schema.json"), "utf8"));

  writeFileSync(schema, `${first.trimEnd().slice(0, -1)},"title":"Updated"}\n`);
  await syncDocsVersion(root, "1.0.0-beta.2");
  await syncDocsVersion(root, "1.0.0");
  const content = readFileSync(registry, "utf8");

  expect(content).toMatch(/^\/\/ Release-managed file\. Do not edit manually;/);

  const state = parseDocsVersions(content);

  expect(state.latest).toBe("1.0");
  expect(state.next).toBeUndefined();
  expect(state.versions["0.20"].release).toBe("0.20.1");
  expect(state.versions["1.0"].release).toBe("1.0.0");
  expect(readFileSync(join(root, "docs/archive/0.20/index.md"), "utf8")).toBe(
    "# Existing current\n",
  );
  expect(readFileSync(join(root, "docs/current/index.md"), "utf8")).toBe("# Frozen current\n");
  expect(readFileSync(join(root, "docs/stable/index.md"), "utf8")).toBe("# Working preview\n");
  expect(existsSync(join(root, "docs/next"))).toBe(false);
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

test("starts the next published preview from reusable stable sources after promotion", async () => {
  const { root, registry } = fixture();
  await syncDocsVersion(root, "1.0.0");
  writeFileSync(join(root, "docs/stable/index.md"), "# Updated stable sources\n");
  await syncDocsVersion(root, "1.1.0-beta.1");

  expect(readFileSync(join(root, "docs/next/index.md"), "utf8")).toBe("# Updated stable sources\n");
  expect(readFileSync(join(root, "docs/current/index.md"), "utf8")).toBe("# Frozen current\n");
  expect(parseDocsVersions(readFileSync(registry, "utf8")).next).toBe("next");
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

test("refreshes stale snapshots for an untagged prepared preview", async () => {
  const { root, registry, schema } = fixture();
  const state = parseDocsVersions(readFileSync(registry, "utf8"));
  state.next = "next";
  state.versions.next = { release: "1.0.0-beta.1", label: "1.0.0 (next)" };
  const committed = JSON.stringify(state);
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
  if (!actualRename) throw new Error("Missing rename implementation");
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
  const { snapshotRelease } = await import("../../docs/scripts/snapshot-release.mts");
  const { root, registry } = fixture();
  const before = readFileSync(registry, "utf8");
  vi.mocked(snapshotRelease).mockRejectedValueOnce(new Error("snapshot build failed"));

  await expect(syncDocsVersion(root, "1.0.0")).rejects.toThrow("snapshot build failed");
  expect(readFileSync(registry, "utf8")).toBe(before);
  expect(existsSync(join(root, "docs/releases/1.0.0"))).toBe(false);
  expect(readFileSync(join(root, "docs/current/index.md"), "utf8")).toBe("# Existing current\n");
});

test("stable patches use stable sources without archiving their line or inventing a preview", async () => {
  const { root, registry } = fixture();
  rmSync(join(root, "docs/next"), { recursive: true });
  await syncDocsVersion(root, "0.20.2");

  expect(parseDocsVersions(readFileSync(registry, "utf8")).latest).toBe("0.20");
  expect(existsSync(join(root, "docs/archive/0.20"))).toBe(false);
  expect(existsSync(join(root, "docs/releases/1.0.0"))).toBe(false);
  expect(readFileSync(join(root, "docs/current/index.md"), "utf8")).toBe("# Frozen current\n");
  expect(readFileSync(join(root, "docs/stable/index.md"), "utf8")).toBe("# Stable sources\n");
  expect(existsSync(join(root, "docs/next"))).toBe(false);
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

test("explicit topic refresh uses matching stable sources without changing release metadata", async () => {
  const { root, registry } = fixture();
  const before = readFileSync(registry, "utf8");
  setPackageVersion(root, "0.20.1");
  vi.mocked(execFileSync).mockReturnValueOnce("docs/fix-guide\n").mockReturnValueOnce("");
  await refreshCurrentDocs(root, true);
  const { snapshotDocs } = await import("../../docs/scripts/snapshot-release.mts");

  expect(vi.mocked(snapshotDocs).mock.calls.at(-1)?.[3]).toBe("stable");
  expect(readFileSync(join(root, "docs/current/index.md"), "utf8")).toBe("# Frozen current\n");
  expect(readFileSync(join(root, "docs/next/index.md"), "utf8")).toBe("# Working preview\n");
  expect(readFileSync(registry, "utf8")).toBe(before);
  expect(existsSync(join(root, "docs/releases"))).toBe(false);
});

test.each(["main", "release/1.0", ""])(
  "topic opt-in does not authorize snapshotting on %j",
  async (branch) => {
    const { root } = fixture();
    vi.mocked(execFileSync).mockReturnValueOnce(branch);

    await expect(refreshCurrentDocs(root, true)).rejects.toThrow("release/0.20");
    expect(readFileSync(join(root, "docs/current/index.md"), "utf8")).toBe("# Existing current\n");
  },
);

test.each(["0.21.0-beta.1", "0.20.2"])(
  "rejects a topic snapshot built from a different workspace release %s",
  async (version) => {
    const { root } = fixture();
    setPackageVersion(root, version);
    vi.mocked(execFileSync).mockReturnValueOnce("docs/fix-guide\n");

    await expect(refreshCurrentDocs(root, true)).rejects.toThrow(
      "requires workspace version 0.20.1",
    );
    expect(readFileSync(join(root, "docs/current/index.md"), "utf8")).toBe("# Existing current\n");
  },
);

test("topic opt-in still refuses to overwrite uncommitted current docs", async () => {
  const { root } = fixture();
  setPackageVersion(root, "0.20.1");
  vi.mocked(execFileSync)
    .mockReturnValueOnce("docs/fix-guide\n")
    .mockReturnValueOnce(" M docs/current/index.md\n");

  await expect(refreshCurrentDocs(root, true)).rejects.toThrow("before refreshing");
  expect(readFileSync(join(root, "docs/current/index.md"), "utf8")).toBe("# Existing current\n");
});

test("keeps current docs when a docs-only snapshot fails", async () => {
  const { root } = fixture();
  const { snapshotDocs } = await import("../../docs/scripts/snapshot-release.mts");
  vi.mocked(execFileSync).mockReturnValueOnce("release/0.20\n").mockReturnValueOnce("");
  vi.mocked(snapshotDocs).mockRejectedValueOnce(new Error("snapshot failed"));

  await expect(refreshCurrentDocs(root)).rejects.toThrow("snapshot failed");
  expect(readFileSync(join(root, "docs/current/index.md"), "utf8")).toBe("# Existing current\n");
});

test("stable patches retain a newer preview and can resume the stable release", async () => {
  const { root, registry } = fixture();
  await syncDocsVersion(root, "1.0.0-beta.1");
  const preview = parseDocsVersions(readFileSync(registry, "utf8"));
  await syncDocsVersion(root, "0.20.2");
  const patched = parseDocsVersions(readFileSync(registry, "utf8"));

  if (!patched.next || !preview.next) throw new Error("Missing preview");

  expect(patched.versions[patched.next]).toEqual(preview.versions[preview.next]);
  expect(patched.versions[patched.latest].release).toBe("0.20.2");
  expect(readFileSync(join(root, "docs/current/index.md"), "utf8")).toBe("# Frozen current\n");
  expect(readFileSync(join(root, "docs/next/index.md"), "utf8")).toBe("# Working preview\n");

  const { snapshotRelease } = await import("../../docs/scripts/snapshot-release.mts");

  expect(vi.mocked(snapshotRelease).mock.calls.at(-1)?.[4]).toBe("stable");
  expect(readFileSync(join(root, "docs/stable/index.md"), "utf8")).toBe("# Stable sources\n");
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

test("a registry rename failure restores both authoring trees along with frozen docs", async () => {
  const { root, registry } = fixture();
  const before = readFileSync(registry, "utf8");
  const rename = vi.mocked(renameSync).getMockImplementation();
  if (!rename) throw new Error("Missing file renamer");
  vi.mocked(renameSync).mockImplementation((from, to) => {
    if (String(to) === registry) throw new Error("registry rename failed");
    rename(from, to);
  });
  try {
    await expect(syncDocsVersion(root, "1.0.0")).rejects.toThrow("registry rename failed");
    expect(readFileSync(registry, "utf8")).toBe(before);
    expect(readFileSync(join(root, "docs/current/index.md"), "utf8")).toBe("# Existing current\n");
    expect(readFileSync(join(root, "docs/stable/index.md"), "utf8")).toBe("# Stable sources\n");
    expect(readFileSync(join(root, "docs/next/index.md"), "utf8")).toBe("# Working preview\n");
    expect(existsSync(join(root, "docs/archive/0.20"))).toBe(false);
  } finally {
    vi.mocked(renameSync).mockImplementation(rename);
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

/** Writes the root manifest that the release check reads. */
function setPackageVersion(root: string, version: string) {
  writeFileSync(join(root, "package.json"), JSON.stringify({ version }));
}

test("checks a prepared untagged preview that the release hook hasn't registered", async () => {
  const { root, registry } = fixture();
  setPackageVersion(root, "1.0.0-beta.1");

  await expect(checkPreparedRelease(root, "--check")).resolves.toBeUndefined();
  await expect(checkPreparedRelease(root, "--resume")).rejects.toThrow("unprepared release");

  // Release preparation then captures the same version and registers it as next.
  await syncDocsVersion(root, "1.0.0-beta.1");
  const state = parseDocsVersions(readFileSync(registry, "utf8"));

  expect(state.next).toBe("next");
  expect(state.versions.next.release).toBe("1.0.0-beta.1");
  expect(existsSync(join(root, "docs/releases/1.0.0-beta.1/snapshot/cssdoc.schema.json"))).toBe(
    true,
  );
  await expect(checkPreparedRelease(root, "--check")).resolves.toBeUndefined();
});

test("rejects unregistered versions that aren't a valid untagged preview", async () => {
  const { root } = fixture();
  const check = async (version: string) => {
    setPackageVersion(root, version);

    await expect(checkPreparedRelease(root, "--check")).rejects.toThrow(
      "does not match package version",
    );
  };
  await check("1.0.0");
  await check("0.20.1-rc.1");
  await check("0.19.0-beta.1");
  setPackageVersion(root, "1.0.0-beta.1");
  vi.mocked(execFileSync).mockReturnValueOnce("v1.0.0-beta.1\n");

  await expect(checkPreparedRelease(root, "--check")).rejects.toThrow(
    "does not match package version",
  );
});

test("records content provenance when promoting or refreshing current docs", async () => {
  const { root } = fixture();
  await syncDocsVersion(root, "1.0.0");
  const current = join(root, "docs/current");
  const record = () =>
    Provenance.assert(JSON.parse(readFileSync(join(current, "snapshot/provenance.json"), "utf8")));

  expect(record()).toEqual({
    source: "commit-id",
    hash: hashSnapshotFiles(readSnapshotTree(current)),
  });
  expect(existsSync(join(root, "docs/archive/0.20/snapshot/provenance.json"))).toBe(false);

  vi.mocked(execFileSync).mockReturnValueOnce("release/1.0\n").mockReturnValueOnce("");
  await refreshCurrentDocs(root);

  expect(record().hash).toBe(hashSnapshotFiles(readSnapshotTree(current)));
});

test("the CI guard accepts current docs exactly as promotion wrote them", async () => {
  const { root } = fixture();
  await syncDocsVersion(root, "1.0.0");
  const { execFileSync: run } = await vi.importActual<typeof ChildProcess>("node:child_process");
  const git = (...args: string[]) => run("git", args, { cwd: root, encoding: "utf8" });
  const mocked = vi.mocked(execFileSync).getMockImplementation();
  if (!mocked) throw new Error("Missing command runner");
  vi.mocked(execFileSync).mockImplementation(run);
  try {
    git("init", "-q");
    git("add", "-A");
    git("-c", "user.name=Test", "-c", "user.email=test@example.invalid", "commit", "-qm", "x");

    expect(() => checkDocsSnapshots(root, "HEAD")).not.toThrow();
  } finally {
    vi.mocked(execFileSync).mockImplementation(mocked);
  }
});

test("restores the source trees even when restoring the archived playground fails", async () => {
  const { root, registry } = fixture();
  addLegacyPlayground(root);
  const before = readFileSync(registry, "utf8");
  const originalIndex = readFileSync(join(root, "docs/current/index.md"), "utf8");
  const write = vi.mocked(writeFileSync).getMockImplementation();
  if (!write) throw new Error("Missing file writer");
  vi.mocked(writeFileSync).mockImplementation((path, ...args) => {
    if (String(path).endsWith("versions.jsonc")) throw new Error("registry write failed");
    write(path, ...args);
  });
  vi.mocked(restoreArchivedPlayground).mockImplementationOnce(() => {
    throw new Error("playground restore failed");
  });
  try {
    await expect(syncDocsVersion(root, "1.0.0")).rejects.toThrow("recover them from");
    expect(readFileSync(join(root, "docs/current/index.md"), "utf8")).not.toBe(
      "# Frozen current\n",
    );
    expect(existsSync(join(root, "docs/archive/0.20"))).toBe(false);
    expect(readFileSync(registry, "utf8")).toBe(before);

    const retained = readdirSync(join(root, "docs")).filter((name) =>
      name.startsWith(".promotion-"),
    );

    expect(retained).toHaveLength(1);
    expect(
      readFileSync(join(root, "docs", retained[0], "playground-backup/index.md"), "utf8"),
    ).toBe(originalIndex);
  } finally {
    vi.mocked(writeFileSync).mockImplementation(write);
  }
});

test("promotion never carries an examples folder into an archive", async () => {
  const { root, registry } = fixture();
  const before = readFileSync(registry, "utf8");
  mkdirSync(join(root, "docs/current/examples"));
  writeFileSync(join(root, "docs/current/examples/tabs.css"), ".tabs {}\n");

  await expect(syncDocsVersion(root, "1.0.0")).rejects.toThrow("docs/current/examples");
  expect(existsSync(join(root, "docs/archive/0.20"))).toBe(false);
  expect(existsSync(join(root, "docs/releases/1.0.0"))).toBe(false);
  expect(readFileSync(registry, "utf8")).toBe(before);

  rmSync(join(root, "docs/current/examples"), { recursive: true });

  const { snapshotRelease } = await import("../../docs/scripts/snapshot-release.mts");
  vi.mocked(snapshotRelease).mockImplementationOnce((_root, target, _release, output) => {
    mkdirSync(join(target, "playground/dist"), { recursive: true });
    writeFileSync(join(target, "playground/dist/playground.js"), "export default {};\n");
    mkdirSync(join(output, "examples"), { recursive: true });
    writeFileSync(join(output, "index.md"), "# Frozen current\n");
    return Promise.resolve();
  });

  await expect(syncDocsVersion(root, "1.0.0")).rejects.toThrow("examples before promoting");
  expect(readFileSync(join(root, "docs/current/index.md"), "utf8")).toBe("# Existing current\n");
});
