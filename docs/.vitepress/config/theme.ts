import type { ThemeInterface } from "@viteplus/versions";
import type { DefaultTheme } from "vitepress";
import type { BannerConfig } from "vitepress-plugin-banner";

import { docsVersions } from "../versions/versions-node.ts";
import { search } from "./search.ts";
import { createSidebars } from "./sidebar.ts";
import { apiSidebar, frozenNav, frozenSidebars } from "./versions.ts";

/** The version switcher is site chrome, so frozen navigation snapshots leave it out. */
const versionSwitcher: DefaultTheme.NavItem = { component: "VersionSwitcher" };

/** Top navigation for the workspace layout, which release snapshots freeze as `nav.json`. */
export const releaseNav: DefaultTheme.NavItem[] = [
  { text: "Guides", link: "/guide/" },
  { text: "API", link: "/api/" },
  { text: "Reference", link: "/reference/" },
  { text: "Playground", link: "/playground" },
];

/** Archiving retires the playground, in either page layout. */
function isPlaygroundItem(item: DefaultTheme.NavItem): boolean {
  return "link" in item && (item.link === "/playground" || item.link === "/guide/playground");
}

/** Per-version navigation restored from each release's snapshot. */
function versionNavs(): Record<string, DefaultTheme.NavItem[]> {
  const navs: Record<string, DefaultTheme.NavItem[]> = {};
  for (const version of Object.keys(docsVersions.versions)) {
    if (version === docsVersions.next) continue;
    const frozen = frozenNav(version);
    // Without a snapshot, the current line shares the root navigation.
    if (frozen === undefined) continue;
    const items =
      version === docsVersions.latest ? frozen : frozen.filter((item) => !isPlaygroundItem(item));
    navs[version] = [...items, versionSwitcher];
  }
  return navs;
}

/** Shared theme navigation and presentation. */
export const themeConfig: ThemeInterface & { banner: BannerConfig } = {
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
        id: "current-preview",
        label: "Preview",
        message: "cssdoc 1.0 is in preview.",
        color: "brand",
        link: { href: "/next/guide/migrating-to-1", text: "Read the migration guide." },
      },
    ],
  },
  footer: {
    message: "Released under the MIT License",
    copyright: "Copyright © 2026-present <a href='https://iywahl.com' target='_blank'>iyWahl</a>",
  },
  logo: { light: "/icon.svg", dark: "/icon-dark.svg" },
  nav: {
    root: [...releaseNav, versionSwitcher],
    ...versionNavs(),
  },
  sidebar: {
    ...createSidebars(apiSidebar),
    ...frozenSidebars(),
  },
  outline: "deep",
  search,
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
};

/** Uses workspace navigation for stable authoring while keeping archives frozen. */
export function stableAuthoringTheme(): typeof themeConfig {
  const { nav } = themeConfig;
  if (!nav || Array.isArray(nav)) throw new Error("Missing versioned theme navigation");
  return {
    ...themeConfig,
    nav: { ...nav, [docsVersions.latest]: nav.root },
    sidebar: Object.fromEntries(
      Object.entries(themeConfig.sidebar ?? {}).filter(
        ([route]) => !route.startsWith(`/${docsVersions.latest}/`),
      ),
    ),
  };
}
