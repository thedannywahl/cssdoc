import { strict as assert } from "node:assert";

import { chromium, firefox, webkit, type Browser } from "playwright";

import { docsVersions } from "../.vitepress/versions/versions-node.ts";
import { withDocsPreview } from "./preview-server.mts";

/** Check a preset in a fresh browser context. */
async function checkVersion(browser: Browser, origin: string, base: string, version: string) {
  const context = await browser.newContext();
  try {
    const page = await context.newPage();
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    const response = await page.goto(`${origin}${base}${version}/playground`, {
      waitUntil: "networkidle",
    });
    assert.ok(response?.ok(), `Could not load the ${version} playground`);

    if (version === docsVersions.next) {
      await page.getByRole("button", { name: "Interpolation", exact: true }).click();
      await page.locator(".pg__resolved .pg__entry").filter({ hasText: "card" }).first().waitFor();
    } else {
      await page.getByRole("button", { name: "bare", exact: true }).click();
      const entry = page.locator(".pg__resolved .pg__entry").first();
      await entry.getByText(".list", { exact: true }).first().waitFor();
    }

    assert.deepEqual(errors, [], `Unhandled page errors in the ${version} playground`);
  } finally {
    await context.close();
  }
}

/** Verify a failed polyfill request is reported to the visitor. */
async function checkLoadFailure(browser: Browser, origin: string, base: string, version: string) {
  const context = await browser.newContext();
  try {
    const page = await context.newPage();
    let blocked = false;
    await page.route("**/assets/chunks/playground-polyfills.*.js", (route) => {
      blocked = true;
      return route.abort();
    });
    const response = await page.goto(`${origin}${base}${version}/playground`);
    assert.ok(response?.ok(), `Could not load the ${version} playground page`);
    await page
      .getByRole("alert")
      .getByText("The playground couldn't load.", { exact: false })
      .waitFor();
    assert.ok(blocked, "The playground polyfill request was not intercepted");
  } finally {
    await context.close();
  }
}

/** Exercise the built playground in each browser engine and active documentation version. */
export async function checkPlayground(): Promise<void> {
  await withDocsPreview(async (origin, base) => {
    const versions = new Set([
      docsVersions.latest,
      ...(docsVersions.next ? [docsVersions.next] : []),
    ]);
    // Keep browser processes and version checks sequential to bound resource use.
    /* eslint-disable no-await-in-loop */
    for (const engine of [chromium, firefox, webkit]) {
      const browser = await engine.launch();
      try {
        for (const version of versions) await checkVersion(browser, origin, base, version);
        await checkLoadFailure(browser, origin, base, docsVersions.latest);
        console.log(`${engine.name()} ${browser.version()}: playground verified`);
      } finally {
        await browser.close();
      }
    }
    /* eslint-enable no-await-in-loop */
  });
}

if (import.meta.main) await checkPlayground();
