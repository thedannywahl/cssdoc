import { strict as assert } from "node:assert";
import { env } from "node:process";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

import { chromium, type Browser } from "playwright";
import { serve } from "vitepress";

import { docsVersions } from "../.vitepress/versions/versions-node.ts";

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
  const docs = fileURLToPath(new URL("../", import.meta.url));
  const app = await serve({ root: docs, port: 0 });
  try {
    const address = app.server.address();
    assert.ok(address !== null && typeof address !== "string", "Preview server has no TCP address");
    const origin = `http://127.0.0.1:${address.port}`;
    const base = env.DOCS_BASE ?? "/";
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
  } finally {
    await promisify(app.server.close.bind(app.server))();
  }
}

if (import.meta.main) await checkSearch();
