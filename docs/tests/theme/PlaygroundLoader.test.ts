// @vitest-environment happy-dom

import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, expect, test, vi } from "vite-plus/test";
import { createSSRApp } from "vue";
import { renderToString } from "vue/server-renderer";

const polyfills = "../../.vitepress/theme/playground-polyfills.ts";
const runtime = "../../.vitepress/theme/VersionedPlayground.vue";

afterEach(() => {
  vi.doUnmock(polyfills);
  vi.doUnmock(runtime);
  vi.restoreAllMocks();
  vi.resetModules();
});

test("does not load polyfills or runtime while rendering on the server", async () => {
  const load = vi.fn<() => void>();
  vi.doMock(polyfills, () => {
    load();
    return {};
  });
  vi.doMock(runtime, () => {
    load();
    return { default: {} };
  });
  const { default: PlaygroundLoader } = await import("../../.vitepress/theme/PlaygroundLoader.vue");

  const html = await renderToString(createSSRApp(PlaygroundLoader));

  expect(html).toContain('role="status"');
  expect(load).not.toHaveBeenCalled();
});

test("loads polyfills before the client runtime and forwards attributes", async () => {
  const calls: string[] = [];
  vi.doMock(polyfills, () => {
    calls.push("polyfills");
    return {};
  });
  vi.doMock(runtime, () => {
    calls.push("runtime");
    return { default: { props: ["version"], template: "<div>{{ version }}</div>" } };
  });
  const { default: PlaygroundLoader } = await import("../../.vitepress/theme/PlaygroundLoader.vue");
  const wrapper = mount(PlaygroundLoader, { attrs: { version: "1.0" } });

  expect(wrapper.get('[role="status"]').text()).toContain("Loading playground");

  await flushPromises();

  expect(calls).toEqual(["polyfills", "runtime"]);
  expect(wrapper.text()).toBe("1.0");

  wrapper.unmount();
});

test.each(["polyfills", "runtime"] as const)(
  "shows a visible error when %s fail",
  async (stage) => {
    const error = new Error(`${stage} unavailable`);
    const runtimeLoaded = vi.fn<() => void>();
    const log = vi.spyOn(console, "error").mockReturnValue(undefined);
    vi.doMock(polyfills, () => {
      if (stage === "polyfills") throw error;
      return {};
    });
    vi.doMock(runtime, () => {
      runtimeLoaded();
      return {
        default: {
          setup() {
            throw error;
          },
          template: "<div />",
        },
      };
    });
    const { default: PlaygroundLoader } =
      await import("../../.vitepress/theme/PlaygroundLoader.vue");
    const wrapper = mount(PlaygroundLoader);

    await flushPromises();

    expect(wrapper.get('[role="alert"]').text()).toContain("couldn't load");
    expect(log).toHaveBeenCalledWith("Failed to load the CSSDoc playground:", expect.any(Error));
    expect(runtimeLoaded).toHaveBeenCalledTimes(stage === "runtime" ? 1 : 0);

    wrapper.unmount();
  },
);
