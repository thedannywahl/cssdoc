import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { Ajv } from "ajv";
import { expect, test, vi } from "vite-plus/test";

import { docsVersions } from "../../.vitepress/versions/versions-node.ts";
import { publishSchemas } from "../../scripts/copy-schema.mts";

function expectPublishedSchema(dir, name) {
  const versions = new Set([
    ...Object.values(docsVersions.versions).map((version) => version.release),
    ...(docsVersions.next ? ["next"] : []),
  ]);
  for (const version of versions) {
    const schema = JSON.parse(readFileSync(join(dir, "schemas", version, `${name}.schema.json`)));

    expect(schema.$id).toBe(`https://cssdoc.dev/schemas/${version}/${name}.schema.json`);
  }
  for (const [version, source] of [
    ["0.18.1", "archive/0.18"],
    ["0.19.0", "archive/0.19"],
    ["0.20.1", "releases/0.20.1"],
  ]) {
    const schema = JSON.parse(readFileSync(join(dir, "schemas", version, `${name}.schema.json`)));
    const snapshot = JSON.parse(
      readFileSync(new URL(`../../${source}/snapshot/${name}.schema.json`, import.meta.url)),
    );
    schema.$id = snapshot.$id;

    expect(schema).toEqual(snapshot);
  }
  for (const [line, version] of Object.entries(docsVersions.versions)) {
    if (line === docsVersions.next) continue;
    const alias = JSON.parse(readFileSync(join(dir, "schemas", line, `${name}.schema.json`)));
    const release = JSON.parse(
      readFileSync(join(dir, "schemas", version.release, `${name}.schema.json`)),
    );

    expect(alias.$id).toBe(`https://cssdoc.dev/schemas/${line}/${name}.schema.json`);

    alias.$id = release.$id;

    expect(alias).toEqual(release);
  }
  const stable = readFileSync(
    join(dir, "schemas", docsVersions.versions[docsVersions.latest].release, `${name}.schema.json`),
    "utf8",
  );

  expect(readFileSync(join(dir, "schemas", `${name}.schema.json`), "utf8")).toBe(stable);
  expect(readFileSync(join(dir, `${name}.schema.json`), "utf8")).toBe(stable);
}

test("publishes release schemas, preview schemas, and latest-stable aliases", () => {
  const dir = mkdtempSync(join(tmpdir(), "cssdoc-schemas-"));
  try {
    publishSchemas(dir);
    for (const name of ["cssdoc", "model"]) {
      expectPublishedSchema(dir, name);
    }
    const historical = JSON.parse(readFileSync(join(dir, "schemas/0.20.1/cssdoc.schema.json")));

    expect(historical.required ?? []).not.toContain("configVersion");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("removes next aliases after promotion without removing exact release schemas", () => {
  const directory = mkdtempSync(join(tmpdir(), "cssdoc-schema-promotion-"));
  const { next } = docsVersions;
  const preview = docsVersions.versions.next;
  try {
    publishSchemas(directory);
    mkdirSync(join(directory, "schemas/next"), { recursive: true });
    for (const name of ["cssdoc", "model"]) {
      writeFileSync(join(directory, "schemas/next", `${name}.schema.json`), "{}\n");
    }
    delete docsVersions.next;
    delete docsVersions.versions.next;
    publishSchemas(directory);
    for (const name of ["cssdoc", "model"]) {
      expect(existsSync(join(directory, "schemas/next", `${name}.schema.json`))).toBe(false);
      expect(existsSync(join(directory, "schemas/0.20.1", `${name}.schema.json`))).toBe(true);
    }
  } finally {
    if (next === undefined) delete docsVersions.next;
    else docsVersions.next = next;
    if (preview === undefined) delete docsVersions.versions.next;
    else docsVersions.versions.next = preview;
    rmSync(directory, { recursive: true, force: true });
  }
});

test("prunes schema folders that no registered release or preview publishes", () => {
  const directory = mkdtempSync(join(tmpdir(), "cssdoc-schema-prune-"));
  try {
    mkdirSync(join(directory, "schemas/9.9.9-beta.1"), { recursive: true });
    writeFileSync(join(directory, "schemas/9.9.9-beta.1/cssdoc.schema.json"), "{}\n");
    writeFileSync(join(directory, "unrelated.txt"), "kept\n");
    publishSchemas(directory);

    expect(existsSync(join(directory, "schemas/9.9.9-beta.1"))).toBe(false);
    expect(existsSync(join(directory, "unrelated.txt"))).toBe(true);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("preview configuration schemas require configVersion", () => {
  const directory = mkdtempSync(join(tmpdir(), "cssdoc-preview-schema-"));
  const { next } = docsVersions;
  try {
    docsVersions.next = "next";
    publishSchemas(directory);
    const schema = JSON.parse(
      readFileSync(join(directory, "schemas/next/cssdoc.schema.json"), "utf8"),
    );

    expect(schema.required).toContain("configVersion");

    const validate = new Ajv({ strict: false }).compile(schema);

    expect(validate({})).toBe(false);
  } finally {
    if (next === undefined) delete docsVersions.next;
    else docsVersions.next = next;
    rmSync(directory, { recursive: true, force: true });
  }
});

test("publishes the preview ignore text schema without inventing historical snapshots", () => {
  const directory = mkdtempSync(join(tmpdir(), "cssdoc-ignore-schema-"));
  const { next } = docsVersions;
  try {
    docsVersions.next = "next";
    publishSchemas(directory);
    const schema = JSON.parse(
      readFileSync(join(directory, "schemas/next/cssdocignore.schema.json"), "utf8"),
    );

    expect(schema.$id).toBe("https://cssdoc.dev/schemas/next/cssdocignore.schema.json");

    const validate = new Ajv({ strict: false }).compile(schema);

    expect(validate("# generated\nbuild/\n!build/keep.css\n")).toBe(true);
    expect(validate({ patterns: ["build/"] })).toBe(false);
    expect(existsSync(join(directory, "schemas/1.0.0/cssdocignore.schema.json"))).toBe(false);
  } finally {
    if (next === undefined) delete docsVersions.next;
    else docsVersions.next = next;
    rmSync(directory, { recursive: true, force: true });
  }
});

test("the config package exposes the ignore schema as a subpath", () => {
  const file = fileURLToPath(import.meta.resolve("@cssdoc/config/cssdocignore.schema.json"));
  const schema = JSON.parse(readFileSync(file, "utf8"));

  expect(schema.type).toBe("string");
});

test("publishes an immutable ignore schema for a new release and rejects a missing snapshot", async () => {
  const directory = mkdtempSync(join(tmpdir(), "cssdoc-ignore-release-"));
  const root = fileURLToPath(new URL("../../releases", import.meta.url));
  const snapshot = join(root, "1.1.0-rc.1/snapshot");
  const prior = join(root, "1.1.0-beta.3/snapshot");
  const schema = readFileSync(
    fileURLToPath(new URL("../../../packages/config/cssdocignore.schema.json", import.meta.url)),
    "utf8",
  );
  let includeIgnore = true;
  vi.resetModules();
  vi.doMock(import("../../.vitepress/versions/versions-node.ts"), async (importOriginal) => {
    const { docsVersions: versions } = await importOriginal();
    return {
      docsVersions: {
        ...versions,
        versions: { ...versions.versions, rc: { release: "1.1.0-rc.1", label: "rc" } },
      },
    };
  });
  vi.doMock(import("node:fs"), async (importOriginal) => {
    const original = await importOriginal();
    return {
      ...original,
      existsSync: (path) =>
        String(path) === snapshot ||
        (String(path) === join(snapshot, "cssdocignore.schema.json")
          ? includeIgnore
          : original.existsSync(path)),
      readFileSync: (path, ...args) => {
        if (String(path) === join(snapshot, "cssdocignore.schema.json")) return schema;
        if (String(path).startsWith(`${snapshot}/`)) {
          return original.readFileSync(
            join(prior, String(path).slice(snapshot.length + 1)),
            ...args,
          );
        }
        return original.readFileSync(path, ...args);
      },
    };
  });
  try {
    const { publishSchemas: publish } = await import("../../scripts/copy-schema.mts");
    publish(directory);
    const exact = JSON.parse(
      readFileSync(join(directory, "schemas/1.1.0-rc.1/cssdocignore.schema.json")),
    );
    const line = JSON.parse(readFileSync(join(directory, "schemas/rc/cssdocignore.schema.json")));

    expect(exact.$id).toBe("https://cssdoc.dev/schemas/1.1.0-rc.1/cssdocignore.schema.json");
    expect(line.$id).toBe("https://cssdoc.dev/schemas/rc/cssdocignore.schema.json");
    expect(exact.type).toBe("string");

    includeIgnore = false;

    expect(() => publish(directory)).toThrow("Missing cssdocignore schema for 1.1.0-rc.1");
  } finally {
    vi.doUnmock("node:fs");
    vi.doUnmock("../../.vitepress/versions/versions-node.ts");
    vi.resetModules();
    rmSync(directory, { recursive: true, force: true });
  }
});

test("the schema publication entry point writes to the public directory", async () => {
  const writeFile = vi.fn();
  const previous = process.argv[1];
  vi.resetModules();
  vi.doMock(import("node:fs"), async (importOriginal) => ({
    ...(await importOriginal()),
    mkdirSync: vi.fn(),
    rmSync: vi.fn(),
    writeFileSync: writeFile,
  }));
  process.argv[1] = fileURLToPath(new URL("../../scripts/copy-schema.mts", import.meta.url));
  try {
    await import("../../scripts/copy-schema.mts");

    expect(writeFile).toHaveBeenCalledWith(
      fileURLToPath(new URL("../../public/cssdoc.schema.json", import.meta.url)),
      expect.any(String),
    );
  } finally {
    process.argv[1] = previous;
    vi.doUnmock("node:fs");
    vi.resetModules();
  }
});

test("rejects malformed release schemas instead of publishing them", async () => {
  vi.resetModules();
  vi.doMock(import("node:fs"), async (importOriginal) => {
    const original = await importOriginal();
    return {
      ...original,
      readFileSync: (path, ...args) =>
        String(path).endsWith("cssdoc.schema.json")
          ? JSON.stringify({ $schema: "wrong", type: "object" })
          : original.readFileSync(path, ...args),
      mkdirSync: vi.fn(),
      rmSync: vi.fn(),
      writeFileSync: vi.fn(),
    };
  });

  try {
    const { publishSchemas: publish } = await import("../../scripts/copy-schema.mts");

    expect(() => publish("/unused")).toThrow("Invalid cssdoc schema");
  } finally {
    vi.doUnmock("node:fs");
    vi.resetModules();
  }
});

test("publishes registered schemas when the releases directory is absent", async () => {
  const directory = mkdtempSync(join(tmpdir(), "cssdoc-schemas-no-releases-"));
  const releases = fileURLToPath(new URL("../../releases", import.meta.url));
  const { release } = docsVersions.versions[docsVersions.latest];
  const schemas = Object.fromEntries(
    ["cssdoc", "model"].map((name) => [
      name,
      readFileSync(join(releases, release, "snapshot", `${name}.schema.json`), "utf8"),
    ]),
  );
  const currentSnapshot = fileURLToPath(new URL("../../current/snapshot", import.meta.url));
  vi.resetModules();
  vi.doMock(import("../../.vitepress/versions/versions-node.ts"), async (importOriginal) => {
    const { docsVersions: versions } = await importOriginal();
    return {
      docsVersions: {
        latest: versions.latest,
        versions: { [versions.latest]: versions.versions[versions.latest] },
      },
    };
  });
  vi.doMock(import("node:fs"), async (importOriginal) => {
    const original = await importOriginal();
    return {
      ...original,
      existsSync: (path) =>
        String(path) === releases || String(path).startsWith(`${releases}/`)
          ? false
          : original.existsSync(path),
      readFileSync: (path, ...args) => {
        for (const [name, content] of Object.entries(schemas)) {
          if (String(path) === join(currentSnapshot, `${name}.schema.json`)) return content;
        }
        return original.readFileSync(path, ...args);
      },
    };
  });
  try {
    const { publishSchemas: publish } = await import("../../scripts/copy-schema.mts");
    publish(directory);

    for (const name of ["cssdoc", "model"]) {
      const actual = JSON.parse(
        readFileSync(join(directory, "schemas", release, `${name}.schema.json`)),
      );
      const expected = JSON.parse(schemas[name]);
      expected.$id = `https://cssdoc.dev/schemas/${release}/${name}.schema.json`;

      expect(actual).toEqual(expected);
    }
  } finally {
    vi.doUnmock("node:fs");
    vi.doUnmock("../../.vitepress/versions/versions-node.ts");
    vi.resetModules();
    rmSync(directory, { recursive: true, force: true });
  }
});
