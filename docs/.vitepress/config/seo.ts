import type { HeadConfig, UserConfig } from "vitepress";

import { docsVersions } from "../versions/versions-node.ts";

/** Matches generated index Markdown paths. */
const INDEX_MARKDOWN = /index\.md$/;
/** Matches the Markdown extension removed from generated page paths. */
const MARKDOWN_EXTENSION = /\.md$/;

/** Maps preview and archived pages to the corresponding current-release URL. */
function canonicalMetadata(hostname: string, path: string): { url: string; nonCurrent: boolean } {
  const [version, ...rest] = path.split("/");
  const nonCurrent =
    Object.hasOwn(docsVersions.versions, version) && version !== docsVersions.latest;
  const canonicalPath = nonCurrent ? [docsVersions.latest, ...rest].join("/") : path;
  const url = `${hostname}/${canonicalPath}`
    .replace(INDEX_MARKDOWN, "")
    .replace(MARKDOWN_EXTENSION, "");
  return { url, nonCurrent };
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
    const title =
      pageData.frontmatter.layout === "home"
        ? "cssdoc — TSDoc, for CSS"
        : frontmatterTitle || pageData.title || siteData.title;
    const pageDescription = frontmatterDescription || pageData.description || siteData.description;
    const { url, nonCurrent } = canonicalMetadata(hostname, pageData.relativePath);
    const head: HeadConfig[] = [
      ["link", { rel: "canonical", href: url }],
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
