import type { DefaultTheme } from "vitepress";
import type { BannerConfig } from "vitepress-plugin-banner";

import { search } from "./search.ts";
import { createSidebars } from "./sidebar.js";
import { apiSidebar, frozenSidebars, legacyArchiveSidebars } from "./versions.ts";

/** Shared theme navigation and presentation. */
export const themeConfig: DefaultTheme.Config & { banner: BannerConfig } = {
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
