import { strict as assert } from "node:assert";

import { chromium, type Browser } from "playwright";

import { docsVersions } from "../.vitepress/versions/versions-node.ts";
import { withDocsPreview } from "./preview-server.mts";

/** Search each version in a fresh browser context and record its requested index. */
async function checkVersion(browser: Browser, origin: string, base: string, version: string) {
  const context = await browser.newContext();
  try {
    const page = await context.newPage();
    const indexes = new Set<string>();
    page.on("request", (request) => {
      const { pathname } = new URL(request.url());
      const name = pathname.slice(pathname.lastIndexOf("/") + 1);
      if (name.startsWith("@localSearchIndex") && !name.startsWith("@localSearchIndex.")) {
        indexes.add(name);
      }
    });
    await page.goto(`${origin}${base}${version}/`, { waitUntil: "networkidle" });
    await page.getByRole("button", { name: "Search", exact: true }).first().click();
    await page.getByRole("searchbox").fill("component");
    const results = page.locator(".VPLocalSearchBox a");
    await results.first().waitFor();
    const links = await results.evaluateAll((elements) =>
      elements.map((element) => element.getAttribute("href")),
    );
    assert.ok(links.length > 0, `No search results for ${version}`);
    for (const link of links) {
      assert.ok(link !== null, `Search result without a link for ${version}`);
      assert.ok(
        link.startsWith(`${base}${version}/`),
        `Foreign search result for ${version}: ${link}`,
      );
    }
    assert.equal(indexes.size, 1, `${version} must load exactly one version-specific search index`);
    return [...indexes][0];
  } finally {
    await context.close();
  }
}

/** Verify the published version indexes against real search results and browser requests. */
export async function checkSearch(): Promise<void> {
  await withDocsPreview(async (origin, base) => {
    const browser = await chromium.launch();
    try {
      const versions = Object.keys(docsVersions.versions);
      const requested = await Promise.all(
        versions.map((version) => checkVersion(browser, origin, base, version)),
      );
      const chunks = new Set(requested);
      assert.equal(chunks.size, versions.length, "Each version must load its own search index");
      console.log(`Search isolation verified for ${chunks.size} documentation versions.`);
    } finally {
      await browser.close();
    }
  });
}

if (import.meta.main) await checkSearch();
