import type { UserConfig } from "vitepress";

/** Color-scheme-specific favicon variants in their rendered order. */
const icons = [
  { scheme: "light", name: "favicon-light.ico", type: "image/x-icon" },
  { scheme: "light", name: "favicon-light.png", type: "image/png", sizes: "512x512" },
  { scheme: "light", name: "icon.svg", type: "image/svg+xml" },
  { scheme: "dark", name: "favicon-dark.ico", type: "image/x-icon" },
  { scheme: "dark", name: "favicon-dark.png", type: "image/png", sizes: "512x512" },
  { scheme: "dark", name: "icon-dark.svg", type: "image/svg+xml" },
];

/** Build site-wide icons, social metadata, and structured data. */
export function siteHead(
  base: string,
  hostname: string,
  description: string,
): NonNullable<UserConfig["head"]> {
  return [
    ["link", { rel: "apple-touch-icon", href: `${base}favicon-light.png`, sizes: "512x512" }],
    ["link", { rel: "icon", href: `${base}favicon.ico`, type: "image/x-icon" }],
    ...icons.map(({ scheme, name, type, sizes }): NonNullable<UserConfig["head"]>[number] => [
      "link",
      {
        rel: "icon",
        media: `(prefers-color-scheme: ${scheme})`,
        href: `${base}${name}`,
        type,
        ...(sizes ? { sizes } : {}),
      },
    ]),
    ["meta", { name: "author", content: "Danny Wahl" }],
    [
      "meta",
      {
        name: "keywords",
        content:
          "CSS, CSS documentation, doc comments, TSDoc, design tokens, linting, stylelint, language server, IntelliSense, VS Code",
      },
    ],
    // Social-card defaults so cssdoc.dev links unfurl into rich previews (Slack, iMessage, X,
    // LinkedIn, Discord, Facebook). Per-page title/description/url are layered on in transformHead.
    ["meta", { property: "og:type", content: "website" }],
    ["meta", { property: "og:site_name", content: "cssdoc" }],
    ["meta", { property: "og:locale", content: "en_US" }],
    ["meta", { property: "og:image", content: `${hostname}/og.png` }],
    ["meta", { property: "og:image:width", content: "1200" }],
    ["meta", { property: "og:image:height", content: "630" }],
    ["meta", { property: "og:image:alt", content: "cssdoc — TSDoc, for CSS" }],
    ["meta", { name: "twitter:card", content: "summary_large_image" }],
    ["meta", { name: "twitter:site", content: "@thedannywahl" }],
    ["meta", { name: "twitter:creator", content: "@thedannywahl" }],
    ["meta", { name: "twitter:image", content: `${hostname}/og.png` }],
    ["meta", { name: "twitter:image:alt", content: "cssdoc — TSDoc, for CSS" }],
    // Schema.org structured data describing the site and its author.
    [
      "script",
      { type: "application/ld+json" },
      JSON.stringify({
        "@context": "https://schema.org",
        "@type": "WebSite",
        name: "cssdoc",
        url: hostname,
        description,
        image: `${hostname}/og.png`,
        author: { "@type": "Person", name: "Danny Wahl", url: "https://iywahl.com" },
      }),
    ],
  ];
}
