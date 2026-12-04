/// <reference lib="dom" />
// @vitest-environment happy-dom

import { mount } from "@vue/test-utils";
import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test";
import { nextTick, ref } from "vue";

import MermaidDiagram from "../../../.vitepress/plugins/mermaid/index.vue";

const isDark = ref(false);
const mermaid = vi.hoisted(() => ({
  initialize: vi.fn<(options: { themeVariables: { primaryColor: string } }) => void>(),
  run: vi.fn<(options: { nodes: Element[]; suppressErrors: boolean }) => Promise<void>>(),
}));
// oxlint-disable-next-line vitest/prefer-import-in-mock -- Only the theme ref is needed outside VitePress.
vi.mock("vitepress", () => ({ useData: () => ({ isDark }) }));
// oxlint-disable-next-line vitest/prefer-import-in-mock -- The diagram renderer is browser-only.
vi.mock("mermaid", () => ({ default: mermaid }));

beforeEach(() => {
  isDark.value = false;
  mermaid.initialize.mockReset();
  mermaid.run.mockReset().mockResolvedValue(undefined);
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

test("renders graph changes and switches accessible labels and themes", async () => {
  const wrapper = mount(MermaidDiagram, { props: { graph: encodeURIComponent("flowchart LR") } });
  await vi.waitFor(() =>
    expect(mermaid.run).toHaveBeenCalledWith({
      nodes: [wrapper.get(".mermaid").element],
      suppressErrors: false,
    }),
  );

  expect(wrapper.get(".mermaid").attributes("aria-label")).toBe(
    "Flow diagram showing component structure",
  );
  expect(wrapper.get(".mermaid").text()).toBe("flowchart LR");
  expect(wrapper.find(".mermaid-controls").exists()).toBe(false);
  expect(mermaid.initialize.mock.lastCall?.[0].themeVariables.primaryColor).toBe("#f6f6f7");

  await wrapper.setProps({ graph: encodeURIComponent("sequenceDiagram") });

  expect(wrapper.get(".mermaid").attributes("aria-label")).toBe("Sequence diagram");

  await wrapper.setProps({ graph: encodeURIComponent("classDiagram") });

  expect(wrapper.get(".mermaid").attributes("aria-label")).toBe("Class diagram");

  await wrapper.setProps({ graph: encodeURIComponent("pie") });

  expect(wrapper.get(".mermaid").attributes("aria-label")).toBe("Mermaid diagram");

  isDark.value = true;
  await nextTick();
  await vi.waitFor(() =>
    expect(mermaid.initialize.mock.lastCall?.[0].themeVariables.primaryColor).toBe("#202127"),
  );
  wrapper.unmount();
});

test("exports and copies an SVG, but does nothing when none exists", async () => {
  const wrapper = mount(MermaidDiagram, {
    props: { graph: encodeURIComponent("flowchart LR"), enableExport: true },
  });
  await vi.waitFor(() => expect(mermaid.run).toHaveBeenCalledWith(expect.anything()));
  const download = vi.spyOn(HTMLAnchorElement.prototype, "click").mockReturnValue(undefined);
  const clipboard = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue(undefined);
  const log = vi.spyOn(console, "error").mockReturnValue(undefined);
  const createUrl = vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:diagram");
  const revokeUrl = vi.spyOn(URL, "revokeObjectURL").mockReturnValue(undefined);
  vi.stubGlobal("event", undefined);
  const buttons = wrapper.findAll(".export-button");
  await buttons[0]?.trigger("click");
  await buttons[1]?.trigger("click");

  expect(download).not.toHaveBeenCalled();
  expect(clipboard).not.toHaveBeenCalled();

  wrapper.get(".mermaid").element.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg"></svg>';
  await buttons[0]?.trigger("click");

  expect(createUrl).toHaveBeenCalledWith(expect.any(Blob));
  expect(download).toHaveBeenCalledWith();
  expect(revokeUrl).toHaveBeenCalledWith("blob:diagram");

  await buttons[1]?.trigger("click");
  await vi.waitFor(() =>
    expect(clipboard).toHaveBeenCalledWith('<svg xmlns="http://www.w3.org/2000/svg"/>'),
  );

  expect(log).not.toHaveBeenCalled();

  const error = new Error("Clipboard unavailable");
  clipboard.mockRejectedValueOnce(error);
  await buttons[1]?.trigger("click");
  await vi.waitFor(() => expect(log).toHaveBeenCalledWith("Failed to copy diagram:", error));

  const copyButton = buttons[1];
  if (copyButton === undefined) throw new Error("Expected a copy button");
  vi.useFakeTimers();
  vi.stubGlobal("event", { target: copyButton.element });
  await copyButton.trigger("click");
  await nextTick();

  expect(copyButton.text()).toBe("✓ Copied!");

  vi.advanceTimersByTime(2000);

  expect(copyButton.text()).toContain("Copy");

  vi.useRealTimers();
  wrapper.unmount();
});

test("reports Mermaid rendering errors", async () => {
  const error = new Error("Invalid diagram");
  mermaid.run.mockRejectedValueOnce(error);
  const log = vi.spyOn(console, "error").mockReturnValue(undefined);
  const wrapper = mount(MermaidDiagram, { props: { graph: "bad" } });
  await vi.waitFor(() => expect(log).toHaveBeenCalledWith("Mermaid rendering error:", error));
  wrapper.unmount();
});
