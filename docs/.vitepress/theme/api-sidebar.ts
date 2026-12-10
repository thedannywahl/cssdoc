import type { DefaultTheme, SiteData } from "vitepress";
import type { InjectionKey, Ref } from "vue";

import { withPackageSidebar } from "../config/sidebar.ts";
import { docsVersionPath } from "../versions/version-registry.ts";
import { siteDocsVersions } from "../versions/versions.ts";

/** Generated TypeDoc navigation uses the default theme's item shape. */
type SidebarItem = DefaultTheme.SidebarItem;
/** A page update, using source-relative paths rather than deployment URLs. */
type SidebarLoader = (relativePath: string, locale: string) => Promise<void>;

/** Starts after hydration so server-rendered navigation stays compact. */
export const apiSidebarKey: InjectionKey<SidebarLoader> = Symbol("api-sidebar");

/** Separate version payloads stay out of server-rendered pages and the initial client bundle. */
const sources = import.meta.glob<SidebarItem[]>(
  [
    "../../next/api/packages/typedoc-sidebar.json",
    "../../stable/api/packages/typedoc-sidebar.json",
    "../../current/api/packages/typedoc-sidebar.json",
    "../../archive/*/reference/typedoc-sidebar.json",
  ],
  { import: "default" },
);

/** Restores version-relative routes while preserving VitePress's inherited link bases. */
function sidebarRoutes(
  config: NonNullable<SiteData<DefaultTheme.Config>["locales"][string]["themeConfig"]>["sidebar"],
  version: string,
): Record<string, SidebarItem[]> {
  if (!config || typeof config !== "object" || Array.isArray(config)) {
    throw new Error(`Missing sidebar routes for ${version}`);
  }
  const prefix = `/${version}/`;
  const routes: Record<string, SidebarItem[]> = {};
  for (const [key, value] of Object.entries(config)) {
    const route = key.startsWith("/") ? key : `/${key}`;
    if (!route.startsWith(prefix)) continue;
    routes[route.slice(prefix.length - 1)] = Array.isArray(value)
      ? value
      : (value?.items ?? []).map((item) => ({ ...item, base: item.base ?? value?.base }));
  }
  return routes;
}

/** Loads only the selected version's TypeDoc navigation and expands its active package. */
export function createApiSidebarLoader(
  siteData: Ref<SiteData<DefaultTheme.Config>>,
  loaders: Record<string, () => Promise<SidebarItem[]>> = sources,
): SidebarLoader {
  const original = siteData.value;
  const currentDirectory =
    import.meta.env.DEV && siteDocsVersions.next === undefined ? "stable" : "current";
  let request = 0;
  return async (relativePath, locale) => {
    const currentRequest = ++request;
    const [version, ...segments] = relativePath.split("/");
    if (!Object.hasOwn(siteDocsVersions.versions, version)) return;
    const directory = docsVersionPath(siteDocsVersions, version);
    const api = directory.startsWith("archive/") ? "reference/" : "api/packages/";
    const path = `/${segments.join("/")}`;
    if (!path.startsWith(`/${api}`)) return;
    const source = directory === "current" ? currentDirectory : directory;
    const load = loaders[`../../${source}/${api}typedoc-sidebar.json`];
    if (load === undefined) throw new Error(`Missing TypeDoc sidebar for ${version}`);
    const generated = await load();
    if (currentRequest !== request) return;
    const localeData = original.locales[locale];
    const config = localeData?.themeConfig?.sidebar ?? original.themeConfig.sidebar;
    const prefix = `/${version}`;
    const routes = sidebarRoutes(config, version);
    const expanded = withPackageSidebar(routes, generated, path);
    if (expanded === routes) return;
    const sidebar = Object.fromEntries(
      Object.entries(expanded).map(([key, items]) => [`${prefix}${key}`, items]),
    );
    siteData.value = {
      ...original,
      locales: {
        ...original.locales,
        [locale]: {
          ...localeData,
          themeConfig: { ...localeData?.themeConfig, sidebar },
        },
      },
    };
  };
}
