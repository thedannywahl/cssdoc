import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

import { expect, test } from "vite-plus/test";

const hook = `
import { registerHooks } from "node:module";
const modules = {
  vitepress: \`export async function serve() {
    return { server: {
      address: () => ({ port: 4321 }),
      close: (callback) => { process.stdout.write("preview closed\\\\n"); callback(); }
    } };
  }\`,
  playwright: \`const engine = { launch: async () => { throw new Error("browser launch failed"); } };
    export const chromium = engine, firefox = engine, webkit = engine;\`,
};
registerHooks({
  resolve(specifier, context, next) {
    if (Object.hasOwn(modules, specifier)) {
      return { url: "data:text/javascript," + encodeURIComponent(modules[specifier]), shortCircuit: true };
    }
    return next(specifier, context);
  },
});
`;
const preload = `data:text/javascript,${encodeURIComponent(hook)}`;

test.each(["check-search.mts", "check-playground.mts"])(
  "%s reports browser launch failures and closes the preview",
  (script) => {
    const path = fileURLToPath(new URL(`../../scripts/${script}`, import.meta.url));
    const result = spawnSync(process.execPath, ["--import", preload, path], { encoding: "utf8" });

    expect(result.status).not.toBe(0);
    expect(result.stderr).toContain("browser launch failed");
    expect(result.stdout).toContain("preview closed");
  },
);
