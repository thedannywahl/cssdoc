import type { VersioningPluginInterface } from "@viteplus/versions/components/version-switcher.component.ts";
import VersionSwitcher from "@viteplus/versions/components/version-switcher.component.vue";
import { installVersionFallback } from "@viteplus/versions/fallback";
import { defineClientComponent, useData } from "vitepress";
import type { Theme } from "vitepress";
import type { BannerThemeConfig } from "vitepress-plugin-banner";
import DefaultTheme from "vitepress/theme";
import { h } from "vue";

import VitePressMermaid from "../plugins/mermaid/index.vue";
import DocArchive from "./DocArchive.vue";
import DocNext from "./DocNext.vue";
import HomeArchive from "./HomeArchive.vue";
import HomeCurrent from "./HomeCurrent.vue";
import HomeNext from "./HomeNext.vue";
import VersionBanner from "./layouts/VersionBanner.vue";
import PageArchive from "./PageArchive.vue";
import PageNext from "./PageNext.vue";
import { versionLayoutName } from "./version-layout.ts";

import "./styles/custom.css";

/** Selects one of the version-specific layouts from route and frontmatter context. */
const VersionedLayout = {
  setup() {
    const { page, theme } = useData<
      BannerThemeConfig & {
        versioning: VersioningPluginInterface;
      }
    >();
    return () => {
      const { layout } = page.value.frontmatter;
      const { banner } = theme.value;
      const selected = versionLayoutName(
        page.value.relativePath,
        layout,
        theme.value.versioning,
        banner !== undefined && banner !== false
          ? banner.rules.some((rule) => rule.id === "current-home" && rule.enabled !== false)
          : false,
      );
      if (selected === "page-next") return h(PageNext);
      if (selected === "doc-next") return h(DocNext);
      if (selected === "home-next") return h(HomeNext);
      if (selected === "home-current") return h(HomeCurrent);
      if (selected === "page-archive") return h(PageArchive);
      if (selected === "doc-archive") return h(DocArchive);
      if (selected === "home-archive") return h(HomeArchive);
      return h(VersionBanner, { kind: "current" });
    };
  },
};

/** Site theme with Mermaid rendering and a client-only playground. */
const theme: Theme = {
  extends: DefaultTheme,
  Layout: VersionedLayout,
  enhanceApp({ app, router, siteData }): void {
    app.component("VersionSwitcher", VersionSwitcher);
    app.component("page-next", PageNext);
    app.component("doc-next", DocNext);
    app.component("home-next", HomeNext);
    app.component("page-archive", PageArchive);
    app.component("doc-archive", DocArchive);
    app.component("home-archive", HomeArchive);
    if (router !== undefined && siteData !== undefined) installVersionFallback(router, siteData);
    // Renders ```mermaid fences (rewritten to <vitepress-mermaid> by the markdown-it plugin).
    app.component("vitepress-mermaid", VitePressMermaid);

    // Client-only: the playground imports the browser-native parser/linter; keep it out of SSR so
    // css-tree never loads on the server and the editable textarea can't cause hydration mismatches.
    app.component(
      "CssdocPlayground",
      defineClientComponent(() => import("./VersionedPlayground.vue")),
    );
  },
};

export default theme;
