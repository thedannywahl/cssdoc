import { defineConfig, mergeConfig } from "vite-plus";
import type { UserConfig } from "vite-plus";

import { baseConfig, docsLint } from "../vite.shared.ts";

const config: UserConfig = mergeConfig(
  baseConfig,
  defineConfig({
    lint: docsLint,
    run: {
      tasks: {
        "lint:markdown": {
          command:
            'vp exec eslint --config eslint.config.mjs --max-warnings 0 "**/*.md" && markdownlint-cli2 --config .markdownlint-cli2.jsonc',
          cache: false,
        },
        "docs:api": { command: "node scripts/generate-api.mts", cache: false },
        "type-check":
          "node ../node_modules/typescript/bin/tsc --noEmit -p .vitepress/tsconfig.json && node ../node_modules/typescript/bin/tsc --noEmit -p tsconfig.typedoc.json",
        "docs:dev": {
          command: "node scripts/generate-api.mts --dev && vitepress dev .",
          cache: false,
        },
        "docs:build": {
          command: "node scripts/prepare-build.mts && vitepress build",
          cache: false,
        },
        "test:search": { command: "node scripts/check-search.mts", cache: false },
        "test:playground": { command: "node scripts/check-playground.mts", cache: false },
        "docs:preview": { command: "vitepress preview", cache: false },
      },
    },
  }),
);

export default config;
