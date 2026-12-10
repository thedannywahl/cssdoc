import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

import {
  defineVersionedConfig,
  type ThemeInterface,
  type VitepressConfigInterface,
} from "@viteplus/versions";
import type { ConfigEnv, DefaultTheme, UserConfig } from "vitepress";
import { banner, type BannerConfig } from "vitepress-plugin-banner";
import llmstxt from "vitepress-plugin-llms";

import workspace from "../../package.json" with { type: "json" };
import { siteHead } from "./config/head.ts";
import { markdown } from "./config/markdown.ts";
import { writeGuideRedirects } from "./config/redirects.ts";
import { currentSitemap, pageMetadata } from "./config/seo.ts";
import { stableAuthoringTheme, themeConfig } from "./config/theme.ts";
import { latestDocsDir, versionsConfig } from "./config/versions.ts";
import { docsBundleBudget } from "./plugins/bundle-budget/index.ts";
import { splitLocalSearchIndex } from "./plugins/local-search/index.ts";
import { expandTheme, pruneThemeBundle } from "./plugins/pantoken-theme/index.ts";
import { checkSiteBudget, oversizedPagesWarning, SITE_LIMIT } from "./plugins/site-budget/index.ts";
import { docsAuthoringSource } from "./versions/authoring-source.ts";
import { authoringVersions } from "./versions/authoring.ts";
import { docsVersionPath } from "./versions/version-registry.ts";
import { docsVersions } from "./versions/versions-node.ts";

// The site is served at its own apex domain (cssdoc.dev), so it lives at the root. DOCS_BASE can still
// override this (e.g. to preview under a project-pages subpath).
/** Base path used for generated site URLs. */
const base = process.env.DOCS_BASE ?? "/";

// Canonical origin, used for the sitemap, per-page canonical links, and absolute social-card URLs.
/** Canonical origin used by sitemap and page metadata. */
const hostname = "https://cssdoc.dev";
// One site-wide description, ~139 chars — a subset of the home hero tagline, long enough for social
// unfurl previews (which want 120–140). Feeds the meta description, Open Graph, Twitter, and JSON-LD.
/** Shared metadata description for social previews and structured data. */
const description =
  "Document CSS with comments — parse them plus the CSS AST into a model, then emit docs, catch drift and misuse, and get editor IntelliSense.";

/** VitePress site configuration, including generated reference pages and theme plugins. */
const config: Omit<VitepressConfigInterface, "themeConfig"> & {
  versionsConfig: typeof versionsConfig;
  themeConfig: ThemeInterface & {
    banner: BannerConfig;
  };
} = {
  base,
  ignoreDeadLinks: false,
  // The plugin creates version locales without language labels or overriding version navigation.
  locales: {},
  rewrites: {},
  versionsConfig,
  lang: "en-US",
  title: "cssdoc",
  description,
  cleanUrls: true,
  sitemap: { hostname, transformItems: currentSitemap },
  srcExclude: ["README.md", "releases/**", "stable/**", ...(docsVersions.next ? [] : ["next/**"])],
  vite: {
    css: { postcss: { plugins: [expandTheme()] } },
    build: { cssCodeSplit: false },
    plugins: [
      banner(),
      splitLocalSearchIndex(),
      docsBundleBudget(),
      pruneThemeBundle(),
      llmstxt({
        title: "cssdoc",
        description,
        workDir: latestDocsDir,
      }),
    ],
  },
  markdown,
  head: siteHead(base, hostname, description),
  transformHead: pageMetadata(hostname),
  transformPageData(pageData) {
    const [, section, directory] = pageData.relativePath.split("/");
    if (
      (section === "api" && directory === "packages") ||
      (section === "reference" && directory === "@cssdoc")
    ) {
      pageData.frontmatter.outline = 2;
    }
  },
  buildEnd(siteConfig) {
    const docsRoot = fileURLToPath(new URL("../", import.meta.url));
    writeGuideRedirects(
      siteConfig.outDir,
      base,
      Object.keys(docsVersions.versions).map((key) => ({
        key,
        source: join(docsRoot, docsVersionPath(docsVersions, key)),
        latest: key === docsVersions.latest,
      })),
    );
    const budget = checkSiteBudget(siteConfig.outDir);
    siteConfig.logger.info(`Site output: ${budget.bytes} bytes (limit: ${SITE_LIMIT} bytes).`);
    const warning = oversizedPagesWarning(budget);
    if (warning) siteConfig.logger.warn(warning);
  },
  themeConfig,
};

/* oxlint-disable typescript/no-unsafe-type-assertion -- @viteplus/versions exposes DeepPartialType, which is circular under TypeScript 7; this bridge pins the known config shape. */
/**
 * Resolve development-only authoring metadata before the version plugin creates routes and locales.
 * Builds use the published registry, including when NODE_ENV or the Vite mode is overridden.
 */
export default function resolveSite({ command }: ConfigEnv): UserConfig<DefaultTheme.Config> {
  // The VitePress alpha CLI passes its options object as command in dev; builds pass "build".
  const development = command !== "build";
  const root = fileURLToPath(new URL("../../", import.meta.url));
  const source = docsAuthoringSource(root);
  const versions = authoringVersions(
    docsVersions,
    workspace.version,
    development,
    source === "next",
  );
  const preview = versions.next;
  const localPreview = preview !== undefined && docsVersions.next === undefined;
  const stableAuthoring = development && preview === undefined;
  const siteConfig = {
    ...config,
    themeConfig: stableAuthoring ? stableAuthoringTheme() : themeConfig,
    srcExclude: [
      "README.md",
      "releases/**",
      stableAuthoring ? "current/**" : "stable/**",
      ...(preview ? [] : ["next/**"]),
    ],
    versionsConfig: {
      ...versionsConfig,
      sources: stableAuthoring
        ? relative(process.cwd(), join(root, "docs/stable"))
        : versionsConfig.sources,
      versions: localPreview
        ? {
            [preview]: {
              label: versions.versions[preview].label,
              path: relative(process.cwd(), fileURLToPath(new URL("../next", import.meta.url))),
            },
            ...versionsConfig.versions,
          }
        : versionsConfig.versions,
    },
    vite: {
      ...config.vite,
      // Use the same effective registry for the preview banner and workspace playground in the client.
      define: { cssdocSiteVersions: JSON.stringify(versions) },
    },
  };
  return (
    defineVersionedConfig as unknown as (
      configuration: Omit<VitepressConfigInterface, "themeConfig"> & {
        versionsConfig: {
          current: string;
          latest: string;
          sources: string;
          archive: string;
          versions: Record<string, { label: string }>;
          versionSwitcher: false;
        };
        themeConfig: ThemeInterface & { banner: BannerConfig };
      },
    ) => UserConfig<DefaultTheme.Config>
  )(siteConfig);
}
/* oxlint-enable typescript/no-unsafe-type-assertion */
