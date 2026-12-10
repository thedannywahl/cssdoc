import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { byTheme } from "@pantoken/tokens";
import { VITEPRESS_TO_INSTUI } from "@pantoken/vitepress";
import postcss, { parse as parsePostcss } from "postcss";
import { build, type Plugin } from "vite-plus";
import { describe, expect, test } from "vite-plus/test";

import {
  expandTheme,
  pruneTheme,
  pruneThemeBundle,
  themeCss,
} from "../../.vitepress/plugins/pantoken-theme/index.js";
import { docsAuthoringSource } from "../../.vitepress/versions/authoring-source.ts";

const SVG_DATA = /data:image\/svg\+xml,(?<data>[^"]+)/gu;
const CUSTOM_PROPERTY_REFERENCE = /var\((?<dependency>[^)]+)\)/gu;

describe("Pantoken docs theme", () => {
  test("uses the official brand bridge without changing neutral surfaces or typography", () => {
    const root = parsePostcss(themeCss());
    const declarations = new Map<string, string>();
    root.walkDecls((declaration) => {
      declarations.set(declaration.prop, declaration.value.trim());
    });
    const brandTokens = Object.entries(VITEPRESS_TO_INSTUI).filter(([property]) =>
      property.startsWith("--vp-c-brand-"),
    );
    for (const [property, token] of brandTokens) {
      expect(declarations.get(property)).toBe(`var(${token})`);
    }

    expect(declarations.has("--vp-c-bg")).toBe(false);
    expect(declarations.has("--vp-font-family-base")).toBe(false);
  });

  test("uses official Aurora colors in background-only light and dark SVGs", () => {
    const css = themeCss();
    const images = [...css.matchAll(SVG_DATA)].map((match) =>
      decodeURIComponent(match.groups!.data),
    );

    expect(images).toHaveLength(2);
    expect(css).toContain("linear-gradient(135deg, #D8FCEB, #C8F3DF)");
    expect(images[0]).toContain("#007352");
    expect(css).toContain("linear-gradient(135deg, #00190F, #051F15)");
    expect(images[1]).toContain("#2BC692");

    for (const image of images) {
      expect(image).toContain('width="56.5685424949" height="56.5685424949"');
      expect(image).not.toContain('preserveAspectRatio="none"');
      expect(image).toContain('patternTransform="rotate(45)"');
      expect(image).not.toContain("<mask");
      expect(image).not.toContain("<text");
      expect(image).not.toContain("cssdoc");
      expect(image).not.toContain('height="10"');
    }

    expect(css).not.toContain("--instui-icon-");
    expect(css).not.toContain("--instui-component-");
  });

  test("fails rather than substituting a missing Aurora color", () => {
    expect(() => themeCss([])).toThrow("Missing literal Pantoken Aurora");

    const tokens = byTheme("rebrand").map((token) =>
      token.name.endsWith("aurora120") ? { ...token, value: "var(--other)" } : token,
    );

    expect(() => themeCss(tokens)).toThrow("Missing literal Pantoken Aurora 120");
  });
});

describe("Pantoken theme expansion", () => {
  test("expands tokens in the stylesheet at build time", async () => {
    const result = await postcss([expandTheme()]).process("@cssdoc-theme;", { from: undefined });

    expect(result.css).not.toContain("@cssdoc-theme");
    expect(result.css).toContain("--instui-primitive-color-aurora-aurora120");
  });

  test("keeps both themes' Pantoken colors for passing and failing fixtures", async () => {
    const root = fileURLToPath(new URL("../../../", import.meta.url));
    const page = readFileSync(
      new URL(
        `../../${docsAuthoringSource(root)}/reference/specification/patterns.md`,
        import.meta.url,
      ),
      "utf8",
    );
    const styles = page.split("<style module>")[1].split("</style>")[0];
    const result = await pruneTheme(themeCss() + styles);
    const colors = byTheme("rebrand").filter(({ name }) =>
      /--instui-color-(?:text|background-pastel)-(?:success|error)$/u.test(name),
    );

    expect(colors).toHaveLength(4);

    for (const { name, value } of colors) {
      expect(result).toContain(`${name}: ${value}`);

      for (const match of value.matchAll(CUSTOM_PROPERTY_REFERENCE)) {
        expect(result).toContain(`${match.groups!.dependency}: #`);
      }
    }
  });

  test("keeps the info badge's themed colors and their dependencies after pruning", async () => {
    const styles = readFileSync(
      new URL("../../.vitepress/theme/styles/custom.css", import.meta.url),
      "utf8",
    );
    const expanded = await postcss([expandTheme()]).process(styles, { from: undefined });
    const result = await pruneTheme(expanded.css);
    const tokens = byTheme("rebrand");
    for (const name of ["--instui-color-text-info", "--instui-color-background-pastel-info"]) {
      const token = tokens.find((entry) => entry.name === name);
      if (!token) throw new Error(`Missing Pantoken token ${name}`);

      expect(result).toContain(`${name}: ${token.value}`);

      for (const match of token.value.matchAll(CUSTOM_PROPERTY_REFERENCE)) {
        expect(result).toContain(`${match.groups!.dependency}: #`);
      }
    }
    const badge = parsePostcss(result).nodes.find(
      (node) =>
        node.type === "rule" && node.selector === ".editor-download-cta__button .VPBadge.top-right",
    );

    expect(badge?.toString()).toContain("color: var(--instui-color-text-info)");
    expect(badge?.toString()).toContain(
      "background-color: var(--instui-color-background-pastel-info)",
    );
  });
});

describe("Pantoken theme pruning", () => {
  test("retains only the Aurora stops referenced by the actual docs theme", async () => {
    const source = readFileSync(
      new URL("../../.vitepress/theme/styles/custom.css", import.meta.url),
      "utf8",
    );
    const expanded = await postcss([expandTheme()]).process(source, { from: undefined });
    const result = await pruneTheme(expanded.css);
    const names = [...new Set(result.match(/--instui-primitive-color-aurora-aurora\d+/gu))];

    expect(names.sort()).toEqual(
      [40, 50, 120, 130, 200].map((step) => `--instui-primitive-color-aurora-aurora${step}`).sort(),
    );
    expect(result).toContain(":root:has(.VPHome)");
    expect(result).toContain("background-size: 56.5685424949px 56.5685424949px");
    expect(result).toContain("background-position: right top");
    expect(result).toContain(":root:has(.VPHome)::before");
    expect(result).toContain("position: absolute");
    expect(result).toContain("inset: 0");
    expect(result).toContain("linear-gradient(to left, black, transparent 66.666667%)");
    expect(result).toContain("linear-gradient(to bottom, black, transparent 66.666667%)");
    expect(result).toContain("mask-composite: intersect");
    expect(result).toContain(".VPNavBar.home");
    expect(result).not.toContain(".VPHome::before");
    expect(result).toContain("--vp-button-brand-hover-text");
    expect(result).not.toContain("#388080");
    expect(result).not.toContain("#1dc4b6");
  });
});

describe("Pantoken production styles", () => {
  test("production minification retains both home and editor pattern pseudo-elements", async () => {
    const source = readFileSync(
      new URL("../../.vitepress/theme/styles/custom.css", import.meta.url),
      "utf8",
    );
    const css = parsePostcss(source);
    css.walkAtRules("import", (rule) => {
      rule.remove();
    });
    const fixture: Plugin = {
      name: "test-home-css",
      resolveId: (id) =>
        id === "virtual:entry" || id === "virtual:theme.css" ? `\0${id}` : undefined,
      load: (id) => {
        if (id === "\0virtual:entry") return 'import "virtual:theme.css"';
        if (id === "\0virtual:theme.css") return css.toString();
        return undefined;
      },
    };
    const result = await build({
      configFile: false,
      logLevel: "silent",
      css: { postcss: { plugins: [expandTheme()] } },
      plugins: [fixture, pruneThemeBundle()],
      build: { write: false, cssCodeSplit: false, rolldownOptions: { input: "virtual:entry" } },
    });
    if (Array.isArray(result) || !("output" in result)) {
      throw new TypeError("Expected build output");
    }
    const style = result.output.find(
      (output) => output.type === "asset" && output.fileName.endsWith(".css"),
    );
    if (style?.type !== "asset") throw new TypeError("Expected CSS asset");
    const compiled = parsePostcss(style.source.toString());
    for (const selector of [":root:has(.VPHome):before", ".editor-download-cta:before"]) {
      const declarations = new Map<string, string>();
      compiled.walkRules((rule) => {
        if (rule.selectors.includes(selector)) {
          rule.walkDecls((declaration) => {
            declarations.set(declaration.prop, declaration.value);
          });
        }
      });

      expect(declarations.get("content")).toBe('""');
      expect(declarations.get("background-image")).toBe("var(--vp-home-pattern-image)");
      expect(declarations.get("position")).toBe("absolute");
      expect(declarations.get("mask-image")).toContain("linear-gradient");
    }
  });
});

describe("Pantoken bundle pruning", () => {
  test("the build plugin prunes the composed CSS asset", async () => {
    const fixture: Plugin = {
      name: "test-css",
      resolveId: (id) => (id === "virtual:entry" ? "\0virtual:entry" : undefined),
      load: (id) => (id === "\0virtual:entry" ? "export default 1" : undefined),
      generateBundle() {
        this.emitFile({
          type: "asset",
          fileName: "style.css",
          source: new TextEncoder().encode(":root { --instui-unused: red; --site-color: blue; }"),
        });
      },
    };
    const result = await build({
      configFile: false,
      logLevel: "silent",
      plugins: [fixture, pruneThemeBundle()],
      build: { write: false, rolldownOptions: { input: "virtual:entry" } },
    });
    if (!Array.isArray(result) && !("output" in result)) {
      throw new TypeError("Expected build output, not a watcher");
    }
    const outputs = Array.isArray(result) ? result.flatMap((item) => item.output) : result.output;
    const style = outputs.find(
      (output) => output.type === "asset" && output.fileName === "style.css",
    );

    expect(style?.type).toBe("asset");

    if (style?.type !== "asset") throw new TypeError("Expected CSS asset");

    expect(style.source).toContain("--site-color: blue");
    expect(style.source).not.toContain("--instui-unused");
  });

  test("the build plugin rejects multiple CSS assets", async () => {
    const fixture: Plugin = {
      name: "test-css",
      resolveId: (id) => (id === "virtual:entry" ? "\0virtual:entry" : undefined),
      load: (id) => (id === "\0virtual:entry" ? "export default 1" : undefined),
      generateBundle() {
        for (const fileName of ["one.css", "two.css"]) {
          this.emitFile({ type: "asset", fileName, source: ":root { color: red }" });
        }
      },
    };

    await expect(
      build({
        configFile: false,
        logLevel: "silent",
        plugins: [fixture, pruneThemeBundle()],
        build: { write: false, rolldownOptions: { input: "virtual:entry" } },
      }),
    ).rejects.toThrow("Pantoken pruning requires composed CSS");
  });

  test("the build plugin accepts bundles without CSS", async () => {
    const fixture: Plugin = {
      name: "test-entry",
      resolveId: (id) => (id === "virtual:entry" ? "\0virtual:entry" : undefined),
      load: (id) => (id === "\0virtual:entry" ? "export default 1" : undefined),
    };

    await expect(
      build({
        configFile: false,
        logLevel: "silent",
        plugins: [fixture, pruneThemeBundle()],
        build: { write: false, rolldownOptions: { input: "virtual:entry" } },
      }),
    ).resolves.toBeDefined();
  });
});

describe("Pantoken theme pruning references", () => {
  test("prunes unused tokens and registrations while preserving runtime and chained references", async () => {
    const css = `
      @property --instui-unused { syntax: "<color>"; inherits: true; initial-value: red; }
      :root {
        --instui-used: green;
        --instui-unused: red;
        --instui-dependency: var(--instui-used);
        --vp-c-brand-1: var(--instui-dependency);
        --runtime-only: blue;
      }
      .dark { --instui-used: lime; }
      .component { border-color: var(--vp-c-brand-1); }
    `;
    const result = await pruneTheme(css);

    expect(result).not.toContain("--instui-unused");
    expect(result).toContain("--instui-used: green");
    expect(result).toContain("--instui-used: lime");
    expect(result).toContain("--instui-dependency");
    expect(result).toContain("--runtime-only: blue");
    expect(result).not.toContain("color: var(--runtime-only)");
  });
});
