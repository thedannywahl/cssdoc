import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { Application, ProjectReflection, RendererEvent, ValidatingFileRegistry } from "typedoc";
import { expect, test, vi } from "vite-plus/test";

import { load } from "../src/index.ts";

test("the render event emits configured CSS pages and sidebar entries", async () => {
  const out = mkdtempSync(join(tmpdir(), "cssdoc-typedoc-plugin-"));
  try {
    const app = await Application.bootstrap({ plugin: [] });
    load(app);
    const event = new RendererEvent(
      out,
      new ProjectReflection("fixture", new ValidatingFileRegistry()),
      [],
    );
    app.renderer.trigger(RendererEvent.END, event);
    expect(existsSync(join(out, "css"))).toBe(false);

    const css = join(out, "input.css");
    const config = join(out, "cssdoc.json");
    writeFileSync(
      css,
      "/** @component button\n * @summary Primary action.\n * @example - Example content.\n */ .button {}",
    );
    writeFileSync(
      config,
      JSON.stringify({
        configVersion: 1,
        render: { headingPrefix: "UI: ", sectionOrder: ["examples"] },
      }),
    );
    writeFileSync(join(out, "typedoc-sidebar.json"), "[]");
    app.options.setValue("cssdocCss", [css]);
    app.renderer.trigger(RendererEvent.END, event);
    expect(existsSync(join(out, "css", "button.md"))).toBe(true);
    app.options.setValue("cssdocConfig", config);
    app.options.setValue("cssdocOut", "styles");
    app.options.setValue("cssdocLabel", "Styles");
    app.options.setValue("cssdocBaseHref", "/styles/");
    app.renderer.trigger(RendererEvent.END, event);

    const page = readFileSync(join(out, "styles", "button.md"), "utf8");
    expect(page).toContain("UI:");
    expect(page).toContain("Example content.");
    expect(readFileSync(join(out, "typedoc-sidebar.json"), "utf8")).toContain('"text": "Styles"');
    expect(readFileSync(join(out, "typedoc-sidebar.json"), "utf8")).toContain("/styles/");
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});

test("the render event reports an invalid config instead of emitting pages", async () => {
  const out = mkdtempSync(join(tmpdir(), "cssdoc-typedoc-config-"));
  try {
    const app = await Application.bootstrap({ plugin: [] });
    load(app);
    const error = vi.spyOn(app.logger, "error").mockReturnValue(undefined);
    const css = join(out, "input.css");
    const config = join(out, "cssdoc.json");
    writeFileSync(css, "/** @component button */ .button {}");
    writeFileSync(config, "{ invalid");
    app.options.setValue("cssdocCss", [css]);
    app.options.setValue("cssdocConfig", config);
    const event = new RendererEvent(
      out,
      new ProjectReflection("fixture", new ValidatingFileRegistry()),
      [],
    );
    app.renderer.trigger(RendererEvent.END, event);
    expect(error).toHaveBeenCalledWith(expect.stringContaining("Invalid JSON"));
    expect(existsSync(join(out, "css"))).toBe(false);

    app.options.setValue("cssdocConfig", join(out, "missing.json"));
    app.renderer.trigger(RendererEvent.END, event);
    expect(error).toHaveBeenCalledTimes(2);
    expect(existsSync(join(out, "css"))).toBe(false);
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});

test("the render event accepts configured custom remark sections", async () => {
  const out = mkdtempSync(join(tmpdir(), "cssdoc-typedoc-remarks-"));
  try {
    const app = await Application.bootstrap({ plugin: [] });
    load(app);
    const css = join(out, "input.css");
    const config = join(out, "cssdoc.json");
    writeFileSync(
      css,
      "/** @component button\n * @remarks troubleshooting - Check the connection.\n */ .button {}",
    );
    writeFileSync(
      config,
      JSON.stringify({
        configVersion: 1,
        remarks: { kinds: { troubleshooting: { enabled: true } } },
        render: { sectionOrder: ["remarks:troubleshooting"] },
      }),
    );
    app.options.setValue("cssdocCss", [css]);
    app.options.setValue("cssdocConfig", config);
    const event = new RendererEvent(
      out,
      new ProjectReflection("fixture", new ValidatingFileRegistry()),
      [],
    );
    app.renderer.trigger(RendererEvent.END, event);

    const page = readFileSync(join(out, "css", "button.md"), "utf8");
    expect(page).toContain("## Troubleshooting");
    expect(page).toContain("Check the connection.");
    expect(page).not.toContain("## Examples");
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
