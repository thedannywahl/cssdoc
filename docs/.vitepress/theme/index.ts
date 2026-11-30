import VersionSwitcher from "@viteplus/versions/components/version-switcher.component.vue";
import { installVersionFallback } from "@viteplus/versions/fallback";
import { defineClientComponent, useData, useRoute } from "vitepress";
import type { Theme } from "vitepress";
import DefaultTheme from "vitepress/theme";
import { h } from "vue";

import VitePressMermaid from "../plugins/vitepress-mermaid/index.vue";
import DocNext from "./DocNext.vue";
import HomeNext from "./HomeNext.vue";
import PageNext from "./PageNext.vue";
import { versionLayoutName } from "./version-layout.ts";

import "./custom.css";

/** Selects one of the version-specific layouts from route and frontmatter context. */
const VersionedLayout = {
  setup() {
    const route = useRoute();
    const { page } = useData();
    return () => {
      const { path } = route;
      const { layout } = page.value.frontmatter;
      const selected = versionLayoutName(path, page.value.relativePath, layout, layout);
      if (selected === "page-next") return h(PageNext);
      if (selected === "doc-next") return h(DocNext);
      if (selected === "home-next") return h(HomeNext);
      return h(DefaultTheme.Layout);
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
    if (router !== undefined && siteData !== undefined) installVersionFallback(router, siteData);
    // Renders ```mermaid fences (rewritten to <vitepress-mermaid> by the markdown-it plugin).
    app.component("vitepress-mermaid", VitePressMermaid);

    // Client-only: the playground imports the browser-native parser/linter; keep it out of SSR so
    // css-tree never loads on the server and the editable textarea can't cause hydration mismatches.
    app.component(
      "CssdocPlayground",
      defineClientComponent(() => import("./CssdocPlayground.vue")),
    );
  },
};

export default theme;
