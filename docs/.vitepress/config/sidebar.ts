import type { DefaultTheme } from "vitepress";

/** Uses VitePress's sidebar item model throughout route construction. */
type SidebarItem = DefaultTheme.SidebarItem;
/** Maps each VitePress route prefix to its sidebar tree. */
type SidebarRoutes = Record<string, SidebarItem[]>;

/** Hand-authored guide navigation. */
const guides: SidebarItem[] = [
  {
    text: "Overview",
    items: [
      { text: "What is cssdoc?", link: "/guide/" },
      { text: "Getting started", link: "/guide/getting-started" },
      { text: "Migrate to 1.0", link: "/guide/migrating-to-1" },
    ],
  },
  {
    text: "Write CSS docs",
    items: [
      { text: "Document a component", link: "/guide/write/authoring" },
      { text: "Describe variants and states", link: "/guide/write/variants-and-states" },
      { text: "Document composition", link: "/guide/write/layouts" },
      { text: "Document embedded CSS", link: "/guide/write/embedded-css" },
      { text: "Add examples and guidance", link: "/guide/write/examples-and-remarks" },
    ],
  },
  {
    text: "Publish and export",
    items: [
      { text: "Generate documentation", link: "/guide/publish/emitters" },
      { text: "Publish alongside TypeDoc", link: "/guide/publish/publish-with-typedoc" },
      { text: "Export to other tools", link: "/guide/publish/generators" },
    ],
  },
  {
    text: "Set up your project",
    items: [
      { text: "Configure cssdoc", link: "/guide/setup/config" },
      { text: "Set up linting", link: "/guide/setup/linting" },
      { text: "Set up your editor", link: "/guide/setup/editor" },
      { text: "Use upstream docs", link: "/guide/setup/providers" },
      { text: "Set up syntax highlighting", link: "/guide/setup/syntax-highlighting" },
    ],
  },
];

/** Hand-authored reference navigation. */
const reference: SidebarItem[] = [
  {
    text: "Authoring",
    items: [
      { text: "Doc-comment tags", link: "/reference/authoring/doc-comment-tags" },
      { text: "Selectors and structure", link: "/reference/authoring/selectors-and-structure" },
      { text: "Prose and examples", link: "/reference/authoring/prose-and-examples" },
      { text: "References and links", link: "/reference/authoring/references" },
      { text: "Inheritance and membership", link: "/reference/authoring/relationships" },
      { text: "Properties and tokens", link: "/reference/authoring/properties-and-tokens" },
    ],
  },
  {
    text: "Project behavior",
    items: [
      { text: "Configuration", link: "/reference/project/config" },
      { text: "Parsing settings", link: "/reference/project/config-parsing" },
      { text: "Lint settings", link: "/reference/project/config-lint" },
      { text: "Render settings", link: "/reference/project/config-render" },
      { text: "Sources and providers", link: "/reference/project/sources-and-providers" },
      { text: "Command line", link: "/reference/project/cli" },
      { text: "Migration and recovery", link: "/reference/project/migration" },
      { text: "Outputs", link: "/reference/project/outputs" },
      { text: "Integrations", link: "/reference/project/integrations" },
      { text: "Syntax highlighting", link: "/reference/project/syntax-highlighting" },
      { text: "Lint rules and diagnostics", link: "/reference/project/lint" },
      { text: "Language server", link: "/reference/project/language-server" },
      { text: "Embedded CSS support", link: "/reference/project/embedded-css-support" },
    ],
  },
  {
    text: "Specification",
    items: [
      { text: "Configuration format", link: "/reference/specification/config-format" },
      { text: "Model format", link: "/reference/specification/model-format" },
      { text: "Formal grammar", link: "/reference/specification/grammar" },
      { text: "Regex patterns", link: "/reference/specification/patterns" },
    ],
  },
];

/** Route used for the documentation reference landing page. */
const referenceHome = "/reference/";

/** Organizes API packages into their documentation sidebar groups. */
const apiGroups = [
  {
    text: "Model and providers",
    packages: [
      "@cssdoc/cssdoc",
      "@cssdoc/core",
      "@cssdoc/spec",
      "@cssdoc/regex",
      "@cssdoc/rules",
      "@cssdoc/config",
      "@cssdoc/index",
      "@cssdoc/providers",
      "@cssdoc/lint-core",
      "@cssdoc/embedded",
      "@cssdoc/dialects",
    ],
  },
  {
    text: "Emitters",
    packages: ["@cssdoc/markdown", "@cssdoc/html", "@cssdoc/json", "@cssdoc/llms"],
  },
  {
    text: "Standard formats",
    packages: ["@cssdoc/cem", "@cssdoc/dtcg", "@cssdoc/vscode-custom-data"],
  },
  {
    text: "Syntax highlighting",
    packages: [
      "@cssdoc/codemirror",
      "@cssdoc/tmlanguage",
      "@cssdoc/grammarkdown-codemirror",
      "@cssdoc/grammarkdown-tmlanguage",
    ],
  },
  {
    text: "Integrations",
    packages: [
      "@cssdoc/cli",
      "@cssdoc/eslint-plugin",
      "@cssdoc/stylelint-plugin",
      "@cssdoc/typedoc",
      "@cssdoc/language-server",
    ],
  },
];

/** Creates a sidebar section containing a single linked item. */
const sectionLink = (text: string, link: string): SidebarItem => ({ items: [{ text, link }] });

/** Builds the shared guide, API, and reference sections for one route type. */
const sectionSidebar = (
  active: "guides" | "api" | "reference",
  apiItems: SidebarItem[] = [],
): SidebarItem[] => [
  sectionLink("Guides", "/guide/"),
  ...(active === "guides" ? guides.map((group) => ({ ...group, collapsed: false })) : []),
  sectionLink("API", "/api/"),
  ...(active === "api" ? apiItems : []),
  sectionLink("Reference", referenceHome),
  ...(active === "reference" ? reference.map((group) => ({ ...group, collapsed: false })) : []),
];

/** Flattens TypeDoc's nested sidebar to package-level links. */
const packageEntries = (items: SidebarItem[]): SidebarItem[] =>
  items.flatMap((item) => {
    if (item.link) return [item];
    return packageEntries(item.items ?? []);
  });

/** Removes nested symbol navigation from a package link. */
const compactPackage = (item: SidebarItem): SidebarItem => {
  const { items: _items, collapsed: _collapsed, ...entry } = item;
  return entry;
};

/** Keeps symbol categories and their nested groups independently collapsible. */
const collapseSymbols = (item: SidebarItem): SidebarItem =>
  item.items ? { ...item, collapsed: true, items: item.items.map(collapseSymbols) } : { ...item };

/** Expands only the selected package within the existing navigation layout. */
const expandPackage = (items: SidebarItem[], active: SidebarItem): SidebarItem[] =>
  items.map((item) => {
    if (item.link === active.link) {
      return {
        ...item,
        collapsed: false,
        items: active.items?.map(collapseSymbols),
      };
    }
    return item.items ? { ...item, items: expandPackage(item.items, active) } : item;
  });

/** Adds package-specific navigation without changing the catalog or release-owned sections. */
export function withPackageSidebar(
  sidebars: SidebarRoutes,
  generated: SidebarItem[],
  path: string,
): SidebarRoutes {
  const entry = packageEntries(generated)
    .filter((item) => item.link !== undefined && path.startsWith(item.link))
    .sort((a, b) => (b.link?.length ?? 0) - (a.link?.length ?? 0))[0];
  if (!entry?.link || !entry.items?.length) return sidebars;
  const prefix = Object.keys(sidebars)
    .sort((a, b) => b.length - a.length)
    .find((candidate) => entry.link?.startsWith(candidate));
  if (prefix === undefined) throw new Error(`Missing API sidebar for ${entry.link}`);
  return { ...sidebars, [entry.link]: expandPackage(sidebars[prefix], entry) };
}

/** Groups package links by category and collects any unlisted packages. */
const groupedPackages = (packages: SidebarItem[]): SidebarItem[] => {
  const known = new Set(apiGroups.flatMap((group) => group.packages));
  const groups = apiGroups.map((group) => ({
    text: group.text,
    collapsed: false,
    items: group.packages.flatMap((name) =>
      packages.filter((item) => item.text === name).map((item) => compactPackage(item)),
    ),
  }));
  const other = packages.filter((item) => !item.text || !known.has(item.text));
  if (other.length > 0) {
    groups.push({
      text: "Other",
      collapsed: false,
      items: other.map((item) => compactPackage(item)),
    });
  }
  return groups.filter((group) => group.items.length > 0);
};

/**
 * Build route-specific sidebars from TypeDoc's generated package tree.
 * Package links remain available without repeating the symbol tree on every page.
 */
export function createSidebars(generated: SidebarItem[]): SidebarRoutes {
  const packages = packageEntries(generated);
  const apiSidebar = sectionSidebar("api", groupedPackages(packages));
  const routes: SidebarRoutes = { "/api/": apiSidebar };
  const referenceSidebar = sectionSidebar("reference");
  routes[referenceHome] = referenceSidebar;
  routes["/guide/"] = sectionSidebar("guides");
  routes["/"] = sectionSidebar("guides");
  return routes;
}
