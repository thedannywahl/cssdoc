import json from "@eslint/json";
import { defineConfig } from "eslint/config";

const rules = {
  "json/no-duplicate-keys": "error",
  "json/no-unsafe-values": "error",
  // Empty keys, Unicode spelling, property order, and scalar roots can be intentional JSON data.
  "json/no-empty-keys": "off",
  "json/no-unnormalized-keys": "off",
  "json/sort-keys": "off",
  "json/top-level-interop": "off",
};

export default defineConfig([
  {
    basePath: import.meta.dirname,
    ignores: [
      // ESLint otherwise includes these extensions by default; Oxlint owns them.
      "**/*.{js,mjs,cjs}",
      "**/node_modules/**",
      "**/dist/**",
      "**/coverage/**",
      ".test-tmp/**",
      "**/.coverage-reports/**",
      "**/.fallow-reports/**",
      "**/.vitest/**",
      "**/.vitepress/cache/**",
      "docs/next/api/packages/**",
      "docs/stable/api/packages/**",
      "**/.worktrees/**",
      "**/.claude/worktrees/**",
      "packages/config/tests/.*-check-*/**",
      "packages/config/tests/{type-aware-check,model-shape,assertions,accessibility,variance,async-declarations,regex-execution,vue-lint-check}-*/**",
      "packages/*/tests/.unsafe-assertion-check-*/**",
      "packages/core/src/.tsdoc-check-*/**",
      "docs/.{vue-check,vue-lint-check,markdown-coverage-check}-*/**",
      ".agents/local/**",
      "servers/vscode/syntaxes/**",
      "servers/zed/target/**",
    ],
  },
  {
    basePath: import.meta.dirname,
    files: ["**/*.json"],
    plugins: { json },
    language: "json/json",
    rules,
  },
  {
    basePath: import.meta.dirname,
    files: [
      "**/*.jsonc",
      "**/.vscode/*.json",
      "**/tsconfig*.json",
      "**/cssdoc.json",
      "**/*.cssdoc.json",
    ],
    plugins: { json },
    language: "json/jsonc",
    languageOptions: { allowTrailingCommas: true },
    rules,
  },
]);
