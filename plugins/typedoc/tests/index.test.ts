import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import * as cssdocConfig from "@cssdoc/config";
import { Application, ProjectReflection, RendererEvent, ValidatingFileRegistry } from "typedoc";
import { expect, test, vi } from "vite-plus/test";

import { load } from "../src/index.ts";

const tsconfig = fileURLToPath(new URL("../../../docs/tsconfig.typedoc.json", import.meta.url));

test("the render event discovers a config or skips CSS output when none exists", async () => {
  const out = mkdtempSync(join(tmpdir(), "cssdoc-typedoc-discovery-"));
  const app = await Application.bootstrap({ plugin: [], tsconfig });
  const cwd = vi.spyOn(process, "cwd").mockReturnValue(out);
  try {
    load(app);
    const error = vi.spyOn(app.logger, "error").mockReturnValue(undefined);
    const event = new RendererEvent(
      out,
      new ProjectReflection("fixture", new ValidatingFileRegistry()),
      [],
    );
    app.renderer.trigger(RendererEvent.END, event);

    expect(error).not.toHaveBeenCalled();
    expect(existsSync(join(out, "css"))).toBe(false);

    writeFileSync(join(out, "cssdoc.json"), '{"configVersion": 1, "sources": ["input.css"]}');
    writeFileSync(join(out, "input.css"), "/** @component button - Discovered. */ .button {}");
    app.renderer.trigger(RendererEvent.END, event);

    expect(readFileSync(join(out, "css", "button.md"), "utf8")).toContain("Discovered.");
    expect(error).not.toHaveBeenCalled();
  } finally {
    cwd.mockRestore();
    rmSync(out, { recursive: true, force: true });
  }
});

test("the render event emits configured CSS pages and sidebar entries", async () => {
  const out = mkdtempSync(join(tmpdir(), "cssdoc-typedoc-plugin-"));
  try {
    const app = await Application.bootstrap({ plugin: [], tsconfig });
    load(app);
    const event = new RendererEvent(
      out,
      new ProjectReflection("fixture", new ValidatingFileRegistry()),
      [],
    );
    const css = join(out, "input.css");
    const config = join(out, "cssdoc.json");
    writeFileSync(
      css,
      "/** @component button - Primary action.\n * @example - Example content.\n */ .button {}",
    );
    writeFileSync(join(out, "excluded.css"), "/** @component excluded */ .excluded {}");
    writeFileSync(
      config,
      JSON.stringify({
        configVersion: 1,
        sources: ["input.css"],
        render: { headingPrefix: "UI: ", sectionOrder: ["examples"] },
      }),
    );
    writeFileSync(join(out, "typedoc-sidebar.json"), "[]");
    app.options.setValue("cssdocConfig", config);
    app.options.setValue("cssdocOut", "styles");
    app.options.setValue("cssdocLabel", "Styles");
    app.options.setValue("cssdocBaseHref", "/styles/");
    app.renderer.trigger(RendererEvent.END, event);

    const page = readFileSync(join(out, "styles", "button.md"), "utf8");

    expect(page).toContain("UI:");
    expect(page).toContain("Example content.");
    expect(existsSync(join(out, "styles", "excluded.md"))).toBe(false);
    expect(readFileSync(join(out, "typedoc-sidebar.json"), "utf8")).toContain('"text": "Styles"');
    expect(readFileSync(join(out, "typedoc-sidebar.json"), "utf8")).toContain("/styles/");
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});

test("the render event reports incomplete project sources without writing pages", async () => {
  const out = mkdtempSync(join(tmpdir(), "cssdoc-typedoc-source-"));
  try {
    const app = await Application.bootstrap({ plugin: [], tsconfig });
    load(app);
    const error = vi.spyOn(app.logger, "error").mockReturnValue(undefined);
    const config = join(out, "cssdoc.json");
    writeFileSync(config, '{"configVersion": 1, "sources": ["*.css"]}');
    writeFileSync(join(out, "broken.css"), ".broken {");
    app.options.setValue("cssdocConfig", config);
    app.renderer.trigger(
      RendererEvent.END,
      new RendererEvent(out, new ProjectReflection("fixture", new ValidatingFileRegistry()), []),
    );

    expect(error).toHaveBeenCalledWith(expect.stringContaining("broken.css"));
    expect(existsSync(join(out, "css"))).toBe(false);
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});

test("the render event forwards an explicitly set global precedence to the project loader", async () => {
  const out = mkdtempSync(join(tmpdir(), "cssdoc-typedoc-precedence-"));
  const loadProject = vi.spyOn(cssdocConfig, "loadProject");
  try {
    const app = await Application.bootstrap({ plugin: [], tsconfig });
    load(app);
    const configPath = join(out, "cssdoc.json");
    writeFileSync(configPath, '{"configVersion": 1}');
    writeFileSync(join(out, "input.css"), "/** @component button */ .button {}");
    app.options.setValue("cssdocConfig", configPath);
    const event = new RendererEvent(
      out,
      new ProjectReflection("fixture", new ValidatingFileRegistry()),
      [],
    );
    app.renderer.trigger(RendererEvent.END, event);

    expect(loadProject).toHaveBeenLastCalledWith(expect.anything(), {
      globalPrecedence: undefined,
    });

    app.options.setValue("cssdocGlobalPrecedence", "global");
    app.renderer.trigger(RendererEvent.END, event);

    expect(loadProject).toHaveBeenLastCalledWith(expect.anything(), { globalPrecedence: "global" });
  } finally {
    loadProject.mockRestore();
    rmSync(out, { recursive: true, force: true });
  }
});

test("the render event reports an invalid config instead of emitting pages", async () => {
  const out = mkdtempSync(join(tmpdir(), "cssdoc-typedoc-config-"));
  try {
    const app = await Application.bootstrap({ plugin: [], tsconfig });
    load(app);
    const error = vi.spyOn(app.logger, "error").mockReturnValue(undefined);
    const css = join(out, "input.css");
    const config = join(out, "cssdoc.json");
    writeFileSync(css, "/** @component button */ .button {}");
    writeFileSync(config, "{ invalid");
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
    const app = await Application.bootstrap({ plugin: [], tsconfig });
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
