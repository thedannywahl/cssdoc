import { afterEach, expect, test, vi } from "vite-plus/test";

import { checkPlayground } from "../../scripts/check-playground.mts";

const state = vi.hoisted(() => ({
  versions: { latest: "1.0", next: "next" },
  address: { port: 4321 },
  urls: [],
  presets: [],
  pageError: undefined,
  responseOk: true,
  blocked: [],
  closeContext: vi.fn(),
  closeBrowser: vi.fn(),
  closeServer: vi.fn((callback) => callback()),
}));

vi.mock(import("vitepress"), () => ({
  serve: () => ({ server: { address: () => state.address, close: state.closeServer } }),
}));

vi.mock(import("playwright"), () => {
  const engine = (engineName) => ({
    name: () => engineName,
    launch: () => ({
      version: () => "test",
      close: state.closeBrowser,
      newContext: () => ({
        close: state.closeContext,
        newPage: () => {
          const locator = {
            filter: () => locator,
            first: () => locator,
            getByText: () => locator,
            waitFor: vi.fn(),
          };
          return {
            route: (_, listener) =>
              listener({
                abort: () => state.blocked.push(engineName),
              }),
            on: (_, listener) => {
              if (state.pageError) listener(new Error(state.pageError));
            },
            goto: (url) => {
              state.urls.push(url);
              return { ok: () => state.responseOk };
            },
            getByRole: (role, options) =>
              role === "alert"
                ? { getByText: () => ({ waitFor: vi.fn() }) }
                : { click: () => state.presets.push(options.name) },
            locator: () => locator,
          };
        },
      }),
    }),
  });
  return { chromium: engine("chromium"), firefox: engine("firefox"), webkit: engine("webkit") };
});

vi.mock(import("../../.vitepress/versions/versions-node.ts"), () => ({
  docsVersions: state.versions,
}));

afterEach(() => {
  state.versions.next = "next";
  state.address = { port: 4321 };
  state.urls = [];
  state.presets = [];
  state.pageError = undefined;
  state.responseOk = true;
  state.blocked = [];
  vi.clearAllMocks();
});

test("checks active versions in each engine and closes resources", async () => {
  await checkPlayground();

  expect(state.urls).toEqual(
    Array.from({ length: 3 }, () => [
      "http://127.0.0.1:4321/1.0/playground",
      "http://127.0.0.1:4321/next/playground",
      "http://127.0.0.1:4321/1.0/playground",
    ]).flat(),
  );
  expect(state.presets).toEqual([
    "bare",
    "Interpolation",
    "bare",
    "Interpolation",
    "bare",
    "Interpolation",
  ]);
  expect(state.blocked).toEqual(["chromium", "firefox", "webkit"]);
  expect(state.closeContext).toHaveBeenCalledTimes(9);
  expect(state.closeBrowser).toHaveBeenCalledTimes(3);
  expect(state.closeServer).toHaveBeenCalledOnce();
});

test("checks the latest version when no preview exists", async () => {
  state.versions.next = undefined;

  await checkPlayground();

  expect(state.urls).toHaveLength(6);
  expect(state.presets).toEqual(["bare", "bare", "bare"]);
});

test.each([
  ["bad response", () => (state.responseOk = false), "Could not load"],
  ["page error", () => (state.pageError = "unexpected"), "Unhandled page errors"],
])("closes resources after a %s", async (_, setup, message) => {
  setup();

  await expect(checkPlayground()).rejects.toThrow(message);
  expect(state.closeContext).toHaveBeenCalledOnce();
  expect(state.closeBrowser).toHaveBeenCalledOnce();
  expect(state.closeServer).toHaveBeenCalledOnce();
});

test("closes the preview server if it has no TCP address", async () => {
  state.address = null;

  await expect(checkPlayground()).rejects.toThrow("Preview server has no TCP address");
  expect(state.closeServer).toHaveBeenCalledOnce();
});
