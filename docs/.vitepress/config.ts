import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { defineVersionedConfig, type VitepressConfigInterface } from "@viteplus/versions";
import type { DefaultTheme, UserConfig } from "vitepress";
import { banner, type BannerConfig } from "vitepress-plugin-banner";
import llmstxt from "vitepress-plugin-llms";

import { siteHead } from "./config/head.ts";
import { markdown } from "./config/markdown.ts";
import { writeGuideRedirects } from "./config/redirects.ts";
import { currentSitemap, pageMetadata } from "./config/seo.ts";
import { themeConfig } from "./config/theme.ts";
import {
  hasLegacySectionNavigation,
  latestDocsDir,
  legacyArchiveVersions,
  versionsConfig,
} from "./config/versions.ts";
import { docsBundleBudget } from "./plugins/bundle-budget/index.js";
import { expandTheme, pruneThemeBundle } from "./plugins/pantoken-theme/index.js";
import { checkSiteBudget } from "./plugins/site-budget/index.js";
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
const config: VitepressConfigInterface & {
  versionsConfig: typeof versionsConfig;
  themeConfig: DefaultTheme.Config & {
    banner: BannerConfig;
  };
} = {
  base,
  ignoreDeadLinks: false,
  locales: {
    root: { lang: "en-US", label: "English" },
  },
  rewrites: {},
  versionsConfig,
  lang: "en-US",
  title: "cssdoc",
  description,
  cleanUrls: true,
  sitemap: { hostname, transformItems: currentSitemap },
  srcExclude: [
    "README.md",
    "releases/**",
    "reference/**",
    ...(docsVersions.next ? [] : ["next/**"]),
  ],
  vite: {
    css: { postcss: { plugins: [expandTheme()] } },
    build: { cssCodeSplit: false },
    plugins: [
      banner(),
      docsBundleBudget(),
      pruneThemeBundle(),
      llmstxt({
        title: "cssdoc",
        description,
        workDir: latestDocsDir,
        ignoreFiles: ["internal/**"],
      }),
    ],
  },
  markdown,
  head: siteHead(base, hostname, description),
  transformHead: pageMetadata(hostname),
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
    const { bytes, oversizedPages, largestPage } = checkSiteBudget(siteConfig.outDir);
    siteConfig.logger.info(`Site output: ${bytes} bytes (limit: 200000000 bytes).`);
    if (largestPage) {
      siteConfig.logger.warn(
        `${oversizedPages} HTML pages exceed the 60000-byte guideline; ` +
          `largest: ${largestPage.path} (${largestPage.bytes} bytes).`,
      );
    }
  },
  themeConfig,
};

/* oxlint-disable typescript/no-unsafe-type-assertion -- @viteplus/versions exposes DeepPartialType, which is circular under TypeScript 7; this bridge pins the known config shape. */
/** VitePress configuration with versioned routes and the plugin's resolved rewrites. */
const resolvedConfig: UserConfig<DefaultTheme.Config> = (
  defineVersionedConfig as unknown as (
    configuration: VitepressConfigInterface & {
      versionsConfig: {
        current: string;
        latest: string;
        sources: string;
        archive: string;
        versions: Record<string, { label: string }>;
        versionSwitcher: false;
      };
    },
  ) => UserConfig<DefaultTheme.Config>
)(config);
/* oxlint-enable typescript/no-unsafe-type-assertion */

// The plugin's root locale doesn't retain version-specific nav entries.
/** Restore version-specific navigation for legacy archives. */
for (const version of legacyArchiveVersions) {
  const archiveLocale = resolvedConfig.locales?.[version];
  if (!archiveLocale) continue;
  archiveLocale.themeConfig = {
    ...archiveLocale.themeConfig,
    nav: [
      { text: "Guides", link: `/${version}/guide/introduction` },
      ...(hasLegacySectionNavigation(version)
        ? [
            { text: "API", link: `/${version}/api/` },
            { text: "Reference", link: `/${version}/guide/reference` },
          ]
        : [
            { text: "Packages", link: `/${version}/guide/packages` },
            { text: "API reference", link: `/${version}/reference/` },
          ]),
      ...(version === docsVersions.latest
        ? [{ text: "Playground", link: `/${version}/guide/playground` }]
        : []),
      { component: "VersionSwitcher" },
    ],
  };
}

// Version routes are represented as locales, but they aren't separate languages.
if (Object.keys(config.locales ?? {}).length === 1) {
  for (const locale of Object.values(resolvedConfig.locales ?? {})) {
    locale.label = "";
  }
}

export default resolvedConfig;
