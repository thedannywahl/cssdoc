import { afterEach, expect, test, vi } from "vite-plus/test";

import { checkSearch } from "../../scripts/check-search.mts";

const state = vi.hoisted(() => ({
  links: undefined,
  index: undefined,
  skipIndex: false,
  address: { port: 4321 },
  closeContext: vi.fn(),
  closeBrowser: vi.fn(),
  closeServer: vi.fn((callback) => callback()),
}));

vi.mock(import("vitepress"), () => ({
  serve: () => ({
    server: { address: () => state.address, close: state.closeServer },
  }),
}));

vi.mock(import("playwright"), () => ({
  chromium: {
    launch: () => ({
      close: state.closeBrowser,
      newContext: () => ({
        close: state.closeContext,
        newPage: () => {
          let request;
          let version;
          let pathname;
          return {
            on: (_, listener) => {
              request = listener;
            },
            goto: (url) => {
              pathname = new URL(url).pathname;
              version = pathname.split("/").findLast(Boolean);
              request({ url: () => "http://127.0.0.1:4321/ordinary.js" });
              request({ url: () => "http://127.0.0.1:4321/@localSearchIndex.js" });
              if (!state.skipIndex) {
                request({
                  url: () => `http://127.0.0.1:4321/@localSearchIndex${state.index ?? version}`,
                });
              }
            },
            getByRole: () => ({
              first: () => ({ click: vi.fn() }),
              fill: vi.fn(),
            }),
            locator: () => ({
              first: () => ({ waitFor: vi.fn() }),
              evaluateAll: (fn) =>
                fn(
                  (state.links ?? [`${pathname}guide/`]).map((href) => ({
                    getAttribute: () => href,
                  })),
                ),
            }),
          };
        },
      }),
    }),
  },
}));

vi.mock(import("../../.vitepress/versions/versions-node.ts"), () => ({
  docsVersions: { versions: { current: {}, next: {} } },
}));

afterEach(() => {
  state.links = undefined;
  state.index = undefined;
  state.skipIndex = false;
  state.address = { port: 4321 };
  vi.clearAllMocks();
});

test("checks version-specific search results and closes all resources", async () => {
  await checkSearch();

  expect(state.closeContext).toHaveBeenCalledTimes(2);
  expect(state.closeBrowser).toHaveBeenCalledOnce();
  expect(state.closeServer).toHaveBeenCalledOnce();
});

test.each([
  [[], "No search results"],
  [[null], "Search result without a link"],
  [["/foreign/guide/"], "Foreign search result"],
])("rejects invalid search results and closes resources", async (links, message) => {
  state.links = links;

  await expect(checkSearch()).rejects.toThrow(message);
  expect(state.closeContext).toHaveBeenCalledTimes(2);
  expect(state.closeBrowser).toHaveBeenCalledOnce();
  expect(state.closeServer).toHaveBeenCalledOnce();
});

test("rejects versions that share a search index", async () => {
  state.index = "shared";

  await expect(checkSearch()).rejects.toThrow("Each version must load its own search index");
});

test("rejects a version that loads no search index", async () => {
  state.skipIndex = true;

  await expect(checkSearch()).rejects.toThrow(
    "must load exactly one version-specific search index",
  );
});

test("closes the preview server if it has no TCP address", async () => {
  state.address = null;

  await expect(checkSearch()).rejects.toThrow("Preview server has no TCP address");
  expect(state.closeServer).toHaveBeenCalledOnce();
});
