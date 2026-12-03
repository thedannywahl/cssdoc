import { defineVersionedConfig, type VitepressConfigInterface } from "@viteplus/versions";
import type { DefaultTheme, UserConfig } from "vitepress";
import { banner, type BannerConfig } from "vitepress-plugin-banner";
import llmstxt from "vitepress-plugin-llms";

import { siteHead } from "./config/head.ts";
import { markdown } from "./config/markdown.ts";
import { pageMetadata } from "./config/seo.ts";
import { createSidebars } from "./config/sidebar.js";
import {
  apiSidebar,
  frozenSidebars,
  latestDocsDir,
  legacyArchiveSidebars,
  versionsConfig,
} from "./config/versions.ts";
import { docsBundleBudget } from "./plugins/bundle-budget/index.js";
import { expandTheme, pruneThemeBundle } from "./plugins/pantoken-theme/index.js";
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
  sitemap: { hostname },
  srcExclude: ["releases/**", "reference/**", ...(docsVersions.next ? [] : ["next/**"])],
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
  themeConfig: {
    banner: {
      position: "nav-bottom",
      role: false,
      rules: [
        {
          id: "next",
          label: "Preview",
          message: "You're viewing next-release documentation.",
          color: "important",
          link: { href: "/", text: "View the current release." },
        },
        {
          id: "archive",
          label: "Archived",
          message: "You're viewing documentation for an older release.",
          color: "warning",
          link: { href: "/", text: "View the current release." },
        },
        {
          id: "current-home",
          enabled: false,
          label: "Announcement",
          message: "1.0.0 is coming soon.",
          color: "brand",
          link: { href: "/1.0.0/", text: "Read more" },
          when: { layouts: ["home"] },
        },
      ],
    },
    footer: {
      message: "Released under the MIT License",
      copyright: "Copyright © 2026-present <a href='https://iywahl.com' target='_blank'>iyWahl</a>",
    },
    logo: { light: "/icon.svg", dark: "/icon-dark.svg" },
    nav: [
      { text: "Guides", link: "/guide/introduction" },
      { text: "API", link: "/api/" },
      { text: "Reference", link: "/guide/reference" },
      { text: "Playground", link: "/guide/playground" },
      { component: "VersionSwitcher" },
    ],
    sidebar: {
      ...createSidebars(apiSidebar),
      ...frozenSidebars(),
      ...Object.fromEntries<DefaultTheme.SidebarItem[]>(
        Object.entries(legacyArchiveSidebars).flatMap(([version, sidebar]) => [
          [`/${version}/reference/`, sidebar],
          [
            `/${version}/`,
            [
              {
                text: "Guide",
                items: [
                  { text: "Introduction", link: "/guide/introduction" },
                  { text: "Getting started", link: "/guide/getting-started" },
                  { text: "Authoring doc comments", link: "/guide/authoring" },
                  { text: "Layouts", link: "/guide/layouts" },
                  { text: "Modifier conventions", link: "/guide/modifier-conventions" },
                  { text: "Configuration", link: "/guide/config" },
                  { text: "Embedded CSS", link: "/guide/embedded-css" },
                  { text: "Emitting docs", link: "/guide/emitters" },
                  { text: "Standard formats", link: "/guide/generators" },
                  { text: "Linting", link: "/guide/linting" },
                  { text: "Editor support", link: "/guide/editor" },
                ],
              },
              {
                text: "Reference",
                items: [
                  { text: "Playground", link: "/guide/playground" },
                  { text: "Packages", link: "/guide/packages" },
                  { text: "Grammar", link: "/guide/grammar" },
                  { text: "Config reference", link: "/guide/config-reference" },
                  { text: "API reference", link: "/reference/" },
                ],
              },
            ],
          ],
        ]),
      ),
    },
    outline: "deep",
    search: { provider: "local" },
    socialLinks: [
      {
        icon: {
          svg: '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 8V4H8"/><rect width="16" height="12" x="4" y="8" rx="2"/><path d="M2 14h2"/><path d="M20 14h2"/><path d="M15 13v2"/><path d="M9 13v2"/></svg>',
        },
        link: "/llms.txt",
        ariaLabel: "llms.txt — documentation for AI agents",
      },
      { icon: "github", link: "https://github.com/thedannywahl/cssdoc" },
    ],
  },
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
for (const version of Object.keys(legacyArchiveSidebars)) {
  const archiveLocale = resolvedConfig.locales?.[version];
  if (!archiveLocale) continue;
  archiveLocale.themeConfig = {
    ...archiveLocale.themeConfig,
    nav: [
      { text: "Guides", link: `/${version}/guide/introduction` },
      { text: "Packages", link: `/${version}/guide/packages` },
      { text: "API reference", link: `/${version}/reference/` },
      { text: "Playground", link: `/${version}/guide/playground` },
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
