/** The 1.0 documentation route, shown at the site root. */
export const CURRENT_DOCS_VERSION = "1.0.0";
/** The legacy documentation route, served below a stable version prefix. */
export const LEGACY_DOCS_VERSION = "0.20.0";

/** Removes leading slashes while composing a version URL. */
const LEADING_SLASHES = /^\/+/u;

/** Removes the configured VitePress base before switching version prefixes. */
function relativePagePath(pathname: string, base: string): string {
  const normalizedBase = base === "/" ? "/" : `/${base.replaceAll(/^\/|\/$/gu, "")}/`;
  const withoutBase =
    normalizedBase !== "/" && pathname.startsWith(normalizedBase)
      ? pathname.slice(normalizedBase.length - 1)
      : pathname;
  const legacyPrefix = "/0.20.0";
  return withoutBase === legacyPrefix || withoutBase.startsWith(`${legacyPrefix}/`)
    ? withoutBase.slice(legacyPrefix.length) || "/"
    : withoutBase || "/";
}

/** Builds a target docs URL that preserves the current page under a selected version. */
export function docsVersionPath(
  pathname: string,
  base: string,
  version: "1.0.0" | "0.20.0",
): string {
  const normalizedBase = base === "/" ? "/" : `/${base.replaceAll(/^\/|\/$/gu, "")}/`;
  const suffix = relativePagePath(pathname, base);
  if (version === "1.0.0") {
    return `${normalizedBase}${suffix.replace(LEADING_SLASHES, "")}` || normalizedBase;
  }
  return `${normalizedBase}${normalizedBase.endsWith("/") ? "" : "/"}0.20.0${suffix === "/" ? "/" : suffix}`;
}
