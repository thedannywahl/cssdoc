import { afterEach, expect, test, vi } from "vite-plus/test";

import workspace from "../../../package.json" with { type: "json" };
import { authoringVersions } from "../../.vitepress/versions/authoring.ts";

const { version } = workspace;

const published = {
  latest: "0.20",
  versions: { "0.20": { release: "0.20.1", label: "0.20" } },
};

afterEach(() => {
  vi.unstubAllGlobals();
  vi.doUnmock("../../.vitepress/versions/versions-node.ts");
  vi.doUnmock("../../.vitepress/versions/authoring-source.ts");
  vi.resetModules();
});

test("first-preview authoring creates an isolated registry and retains stable metadata", () => {
  const before = structuredClone(published);
  const local = authoringVersions(published, version, true, true);

  expect(local.next).toBe("next");
  expect(local.versions.next).toEqual({ release: version, label: "Next (local)" });
  expect(local.versions["0.20"]).toEqual(published.versions["0.20"]);
  expect(published).toEqual(before);
  expect(authoringVersions(published, version, false, true)).toBe(published);
  expect(authoringVersions(published, version, true, false)).toBe(published);
});

test("a published preview is never replaced by a local release", () => {
  const preview = {
    ...published,
    next: "next",
    versions: { ...published.versions, next: { release: "1.0.0-beta.2", label: "1.0 (next)" } },
  };

  expect(authoringVersions(preview, version, true, true)).toBe(preview);
});

test("the local overlay refuses to replace an existing published key", () => {
  expect(() =>
    authoringVersions(
      { ...published, versions: { next: published.versions["0.20"] } },
      version,
      true,
      true,
    ),
  ).toThrow("already a published version");
});

test("dev serves stable authoring sources without inventing a preview; builds stay frozen", async () => {
  vi.doMock(import("../../.vitepress/versions/authoring-source.ts"), () => ({
    docsAuthoringSource: () => "stable",
  }));
  vi.doMock(import("../../.vitepress/versions/versions-node.ts"), async (importOriginal) => {
    const { docsVersions } = await importOriginal();
    const { next: _next, ...versions } = docsVersions.versions;
    return { docsVersions: { latest: docsVersions.latest, versions } };
  });
  const { default: resolveSite } = await import("../../.vitepress/config.ts");
  const { docsVersions } = await import("../../.vitepress/versions/versions-node.ts");
  const before = structuredClone(docsVersions);
  const dev = resolveSite({ command: "serve", mode: "development" });
  const client = JSON.parse(String(dev.vite?.define?.cssdocSiteVersions));

  expect(dev.srcExclude).toContain("next/**");
  expect(dev.srcExclude).toContain("current/**");
  expect(dev.srcExclude).not.toContain("stable/**");
  expect(dev.themeConfig.versioning.versions).not.toContain("next");
  expect(dev.rewrites("docs/stable/guide/getting-started.md")).toBe(
    `${docsVersions.latest}/guide/getting-started.md`,
  );
  expect(client).toEqual(before);

  vi.stubGlobal("cssdocSiteVersions", client);
  const browser = await import("../../.vitepress/versions/versions.ts");

  expect(browser.siteDocsVersions).toEqual(client);

  const build = resolveSite({ command: "build", mode: "development" });

  expect(build.srcExclude).toContain("next/**");
  expect(build.srcExclude).toContain("stable/**");
  expect(build.srcExclude).not.toContain("current/**");
  expect(build.themeConfig.versioning.versions).not.toContain("next");
  expect(JSON.parse(String(build.vite?.define?.cssdocSiteVersions))).toEqual(before);
  expect(docsVersions).toEqual(before);

  // VitePress 2's alpha CLI forwards parsed options in place of the serve command.
  const cliDev = resolveSite({ command: { _: ["dev"], port: 4175 }, mode: "development" });

  expect(cliDev.srcExclude).toContain("current/**");
  expect(cliDev.themeConfig.versioning.versions).not.toContain("next");
});
