import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { expect, test, vi } from "vite-plus/test";

import {
  discoverConfigDirectories,
  parseClientSettings,
  parseInitializationOptions,
} from "../src/workspace.ts";

test("client configuration maps hover settings and rejects malformed values", () => {
  expect(
    parseClientSettings({
      hover: { detail: "custom", sections: { examples: "off" }, sectionOrder: ["summary"] },
    }),
  ).toEqual({
    hoverDetail: "custom",
    hoverSections: { examples: "off" },
    hoverSectionOrder: ["summary"],
  });

  for (const key of ["css", "include", "exclude"]) {
    expect(() => parseClientSettings({ [key]: [] })).toThrow("use sources in cssdoc.json");
    expect(() => parseInitializationOptions({ [key]: [] })).toThrow("use sources in cssdoc.json");
  }

  expect(() => parseClientSettings({ hover: { sectionOrder: ["unknown"] } })).toThrow(
    "cssdoc.hover.sectionOrder",
  );
  expect(() => parseClientSettings({ hover: { sections: { summary: "sometimes" } } })).toThrow(
    "cssdoc.hover.sections.summary",
  );
  expect(
    parseClientSettings({ editor: { providerDiscovery: false, providerScanDepth: 0 } }),
  ).toEqual({
    providerDiscovery: false,
    providerScanDepth: 0,
  });
  expect(() => parseClientSettings({ editor: { providerScanDepth: -1 } })).toThrow(
    "cssdoc.editor.providerScanDepth",
  );
  expect(parseClientSettings({ editor: { providerScanExclude: ["fixtures/*"] } })).toEqual({
    providerScanExclude: ["fixtures/*"],
  });
  expect(() => parseClientSettings({ editor: { providerScanExclude: [1] } })).toThrow(
    "cssdoc.editor.providerScanExclude",
  );
});

test("initialization validates settings", () => {
  const warn = vi.fn<(message: string) => void>();

  expect(
    parseInitializationOptions({ css: [], include: [], hoverDetail: "compact" }, warn),
  ).toEqual({
    hoverDetail: "compact",
  });
  expect(warn.mock.calls).toEqual([
    ["cssdoc.css was removed; use sources in cssdoc.json"],
    ["cssdoc.include was removed; use sources in cssdoc.json"],
  ]);
  expect(parseInitializationOptions({ hoverDetail: "compact" })).toEqual({
    hoverDetail: "compact",
  });
  expect(() => parseInitializationOptions({ providerScanDepth: -1 })).toThrow(
    "cssdoc.editor.providerScanDepth",
  );
  expect(parseInitializationOptions({ providerScanExclude: ["fixtures/migration"] })).toEqual({
    providerScanExclude: ["fixtures/migration"],
  });
  expect(parseInitializationOptions({ hoverPresentation: "vscode" })).toEqual({
    hoverPresentation: "vscode",
  });
  expect(() => parseInitializationOptions({ hoverPresentation: "zed" })).toThrow(
    "hoverPresentation",
  );
});

test("validates malformed client and initialization settings", () => {
  for (const [value, message] of [
    [42, "cssdoc settings must be an object"],
    [{ hover: null }, "cssdoc.hover must be an object"],
    [{ hover: { detail: "brief" } }, "cssdoc.hover.detail"],
    [{ hover: { sections: [] } }, "cssdoc.hover.sections must be an object"],
    [{ editor: [] }, "cssdoc.editor must be an object"],
    [{ editor: { providerGlobs: "yes" } }, "cssdoc.editor.providerGlobs"],
    [{ editor: { circularReferenceMode: "other" } }, "cssdoc.editor.circularReferenceMode"],
  ] as const) {
    expect(() => parseClientSettings(value)).toThrow(message);
  }

  expect(parseClientSettings(null)).toEqual({});
  expect(parseInitializationOptions(undefined)).toEqual({});
  expect(() => parseInitializationOptions("invalid")).toThrow(
    "cssdoc initialization options must be an object",
  );
  expect(
    parseClientSettings({ editor: { providerGlobs: true, circularReferenceMode: "last" } }),
  ).toEqual({ providerGlobs: true, circularReferenceMode: "last" });
});

test("configuration discovery respects depth and skips dependency directories", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-config-discovery-"));
  try {
    mkdirSync(join(root, "nested", "deep"), { recursive: true });
    mkdirSync(join(root, "node_modules", "pkg"), { recursive: true });
    for (const name of ["coverage", "out", "target"]) {
      mkdirSync(join(root, name));
      writeFileSync(join(root, name, "cssdoc.json"), "{}");
    }
    for (const dir of [
      root,
      join(root, "nested"),
      join(root, "nested", "deep"),
      join(root, "node_modules", "pkg"),
    ]) {
      writeFileSync(join(dir, "cssdoc.json"), "{}");
    }

    expect(discoverConfigDirectories(root, { providerScanDepth: 1 })).toEqual(
      [root, join(root, "nested")].toSorted(),
    );
    expect(discoverConfigDirectories(root, { providerScanDepth: 3 })).toEqual(
      [root, join(root, "nested"), join(root, "nested", "deep")].toSorted(),
    );
    expect(discoverConfigDirectories(root, { providerScanExclude: ["./nested/de*"] })).toEqual(
      [root, join(root, "nested")].toSorted(),
    );
    expect(discoverConfigDirectories(root, { providerScanExclude: ["nested"] })).toEqual([root]);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("configuration discovery reports unreadable directories instead of failing when requested", () => {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-config-missing-"));
  try {
    const missing = join(root, "missing");
    const onError = vi.fn<(directory: string, error: unknown) => void>();

    expect(discoverConfigDirectories(missing, {}, onError)).toEqual([]);
    expect(onError).toHaveBeenCalledWith(missing, expect.any(Error));
    expect(() => discoverConfigDirectories(missing, {})).toThrow(/ENOENT/u);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
