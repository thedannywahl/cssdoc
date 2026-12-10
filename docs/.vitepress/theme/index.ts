import type { VersioningPluginInterface } from "@viteplus/versions/components/version-switcher.component.ts";
import VersionSwitcher from "@viteplus/versions/components/version-switcher.component.vue";
import { installVersionFallback } from "@viteplus/versions/fallback";
import { defineClientComponent, useData, useRoute, withBase } from "vitepress";
import type { DefaultTheme as ThemeConfig, EnhanceAppContext, SiteData, Theme } from "vitepress";
import type { BannerThemeConfig } from "vitepress-plugin-banner";
import DefaultTheme from "vitepress/theme";
import { h, inject, onMounted, watch, type Ref } from "vue";

import VitePressMermaid from "../plugins/mermaid/index.vue";
import { siteDocsVersions as docsVersions } from "../versions/versions.ts";
import { apiSidebarKey, createApiSidebarLoader } from "./api-sidebar.ts";
import PreviewNotFound from "./layouts/PreviewNotFound.vue";
import VersionBanner from "./layouts/VersionBanner.vue";
import { versionBannerKind } from "./version-layout.ts";

import "./styles/custom.css";

/** Selects version-specific banners while retaining VitePress's page layout. */
const VersionedLayout = {
  setup() {
    const { page, theme, localeIndex } = useData<
      BannerThemeConfig & {
        versioning: VersioningPluginInterface;
      }
    >();
    const route = useRoute();
    const loadSidebar = inject(apiSidebarKey);
    onMounted(() => {
      if (loadSidebar) {
        watch(
          () => [page.value.relativePath, localeIndex.value] as const,
          ([path, locale]) => loadSidebar(path, locale),
          { immediate: true },
        );
      }
    });
    return () => {
      const { banner } = theme.value;
      const kind = versionBannerKind(
        page.value.relativePath,
        theme.value.versioning,
        docsVersions.next,
        banner !== undefined && banner !== false
          ? banner.rules.some((rule) => rule.id === "current-preview" && rule.enabled !== false)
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
              "not-found": () => h(PreviewNotFound),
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
  enhanceApp({
    app,
    router,
    siteData,
  }: Omit<EnhanceAppContext, "siteData"> & {
    siteData: Ref<SiteData<ThemeConfig.Config>>;
  }): void {
    app.component("VersionSwitcher", VersionSwitcher);
    if (siteData !== undefined) app.provide(apiSidebarKey, createApiSidebarLoader(siteData));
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
