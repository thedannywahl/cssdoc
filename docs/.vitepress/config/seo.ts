import type { UserConfig } from "vitepress";

/** Matches generated index Markdown paths. */
const INDEX_MARKDOWN = /index\.md$/;
/** Matches the Markdown extension removed from generated page paths. */
const MARKDOWN_EXTENSION = /\.md$/;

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
    const url = `${hostname}/${pageData.relativePath}`
      .replace(INDEX_MARKDOWN, "")
      .replace(MARKDOWN_EXTENSION, "");
    return [
      ["link", { rel: "canonical", href: url }],
      ["meta", { property: "og:title", content: title }],
      ["meta", { property: "og:description", content: pageDescription }],
      ["meta", { property: "og:url", content: url }],
      ["meta", { name: "twitter:title", content: title }],
      ["meta", { name: "twitter:description", content: pageDescription }],
    ];
  };
}
