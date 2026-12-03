import type { VersioningPluginInterface } from "@viteplus/versions/components/version-switcher.component.ts";
import VersionSwitcher from "@viteplus/versions/components/version-switcher.component.vue";
import { installVersionFallback } from "@viteplus/versions/fallback";
import { defineClientComponent, useData, useRoute, withBase } from "vitepress";
import type { Theme } from "vitepress";
import type { BannerThemeConfig } from "vitepress-plugin-banner";
import DefaultTheme from "vitepress/theme";
import { h } from "vue";

import VitePressMermaid from "../plugins/mermaid/index.vue";
import { docsVersions } from "../versions/versions.ts";
import VersionBanner from "./layouts/VersionBanner.vue";
import { versionBannerKind } from "./version-layout.ts";

import "./styles/custom.css";

/** Selects version-specific banners while retaining VitePress's page layout. */
const VersionedLayout = {
  setup() {
    const { page, theme } = useData<
      BannerThemeConfig & {
        versioning: VersioningPluginInterface;
      }
    >();
    const route = useRoute();
    return () => {
      const { layout } = page.value.frontmatter;
      const { banner } = theme.value;
      const kind = versionBannerKind(
        page.value.relativePath,
        layout,
        theme.value.versioning,
        docsVersions.next,
        banner !== undefined && banner !== false
          ? banner.rules.some((rule) => rule.id === "current-home" && rule.enabled !== false)
          : false,
      );
      const previewPath = withBase("/next");
      const previewEnded =
        docsVersions.next === undefined &&
        (route.path === previewPath || route.path.startsWith(`${previewPath}/`));
      return h(
        VersionBanner,
        { kind },
        previewEnded
          ? {
              "not-found": () =>
                h("main", { class: "container" }, [
                  h("h1", "Preview no longer available"),
                  h("p", "This preview has been released. Visit the current documentation."),
                  h("a", { href: withBase("/") }, "Current documentation"),
                ]),
            }
          : {},
      );
    };
  },
};

/** Site theme with Mermaid rendering and a client-only playground. */
const theme: Theme = {
  extends: DefaultTheme,
  Layout: VersionedLayout,
  enhanceApp({ app, router, siteData }): void {
    app.component("VersionSwitcher", VersionSwitcher);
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
