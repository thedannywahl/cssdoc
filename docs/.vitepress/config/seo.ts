import { existsSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import type { HeadConfig, UserConfig } from "vitepress";

import { docsVersionPath } from "../versions/version-registry.ts";
import { docsVersions } from "../versions/versions-node.ts";

/** Source root, independent of the caller's working directory. */
const docsRoot = fileURLToPath(new URL("../../", import.meta.url));

/** Matches generated index Markdown paths. */
const INDEX_MARKDOWN = /index\.md$/;
/** Matches the Markdown extension removed from generated page paths. */
const MARKDOWN_EXTENSION = /\.md$/;

/** Turns a Markdown source path into a clean page URL. */
function pageUrl(hostname: string, path: string): string {
  return `${hostname}/${path}`.replace(INDEX_MARKDOWN, "").replace(MARKDOWN_EXTENSION, "");
}

/** Whether the current release has a source page at a version-relative Markdown path. */
function currentPageExists(path: string): boolean {
  return existsSync(join(docsRoot, docsVersionPath(docsVersions, docsVersions.latest), path));
}

/**
 * Maps preview and archived pages to the matching current-release URL. A page with no current
 * counterpart gets no canonical link and keeps its own Open Graph URL, so it doesn't point search
 * engines at a missing page.
 */
function canonicalMetadata(
  hostname: string,
  path: string,
): { url: string; canonical?: string; nonCurrent: boolean } {
  const [version, ...rest] = path.split("/");
  const nonCurrent =
    Object.hasOwn(docsVersions.versions, version) && version !== docsVersions.latest;
  const own = pageUrl(hostname, path);
  if (!nonCurrent) return { url: own, canonical: own, nonCurrent };
  const currentPath = rest.join("/");
  if (!currentPageExists(currentPath)) return { url: own, nonCurrent };
  const canonical = pageUrl(hostname, [docsVersions.latest, currentPath].join("/"));
  return { url: canonical, canonical, nonCurrent };
}

/** Shared VitePress page and site data used to build SEO metadata. */
type SeoHeadContext = Parameters<NonNullable<UserConfig["transformHead"]>>[0];

/** Resolves the title from frontmatter and site fallbacks. */
function seoTitle(
  pageData: SeoHeadContext["pageData"],
  siteData: SeoHeadContext["siteData"],
  frontmatterTitle: unknown,
): string {
  return pageData.frontmatter.layout === "home"
    ? "cssdoc — TSDoc, for CSS"
    : typeof frontmatterTitle === "string" && frontmatterTitle
      ? frontmatterTitle
      : pageData.title || siteData.title;
}

/** Resolves the description from frontmatter and site fallbacks. */
function seoDescription(
  pageData: SeoHeadContext["pageData"],
  siteData: SeoHeadContext["siteData"],
  frontmatterDescription: unknown,
): string {
  return typeof frontmatterDescription === "string" && frontmatterDescription
    ? frontmatterDescription
    : pageData.description || siteData.description;
}

/** Build per-page social metadata and canonical URLs. */
export function pageMetadata(hostname: string): NonNullable<UserConfig["transformHead"]> {
  return ({ pageData, siteData }) => {
    const frontmatterTitle: unknown = pageData.frontmatter.title;
    const frontmatterDescription: unknown = pageData.frontmatter.description;
    if (frontmatterTitle !== undefined && typeof frontmatterTitle !== "string") {
      throw new TypeError("Page frontmatter title must be a string");
    }
    if (frontmatterDescription !== undefined && typeof frontmatterDescription !== "string") {
      throw new TypeError("Page frontmatter description must be a string");
    }
    const title = seoTitle(pageData, siteData, frontmatterTitle);
    const pageDescription = seoDescription(pageData, siteData, frontmatterDescription);
    const { url, canonical, nonCurrent } = canonicalMetadata(hostname, pageData.relativePath);
    const canonicalLink: HeadConfig[] =
      canonical === undefined ? [] : [["link", { rel: "canonical", href: canonical }]];
    const head: HeadConfig[] = [
      ...canonicalLink,
      ["meta", { property: "og:title", content: title }],
      ["meta", { property: "og:description", content: pageDescription }],
      ["meta", { property: "og:url", content: url }],
      ["meta", { name: "twitter:title", content: title }],
      ["meta", { name: "twitter:description", content: pageDescription }],
    ];
    if (nonCurrent) head.push(["meta", { name: "robots", content: "noindex, follow" }]);
    return head;
  };
}

/** Search engines should see only pages from the current release. */
export const currentSitemap: NonNullable<NonNullable<UserConfig["sitemap"]>["transformItems"]> = (
  items,
) =>
  items
    .filter((item) => item.url.startsWith(`${docsVersions.latest}/`))
    .map((item) => ({ ...item, links: [] }));
