import { fileURLToPath } from "node:url";

import type { UserConfig } from "vite-plus";

import config from "../../vite.coverage.config.ts";

// Vitest excludes its root config filenames. A nested root lets it measure the real files.
const rootCoverageConfig: UserConfig = {
  ...config,
  root: fileURLToPath(new URL("../../packages/config/", import.meta.url)),
  test: {
    ...config.test,
    include: ["tests/toolchain.test.ts"],
    coverage: {
      ...config.test?.coverage,
      allowExternal: true,
      include: ["../../vite.{config,coverage.config}.ts"],
    },
  },
};

export default rootCoverageConfig;
