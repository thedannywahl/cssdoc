import vue from "@vitejs/plugin-vue";
import { configDefaults, defineConfig, mergeConfig } from "vite-plus";
import type { UserConfig } from "vite-plus";

import { fileLineLint, readFileLinePolicy } from "./scripts/quality/file-line-policy.mts";
import { baseConfig, docsLint } from "./vite.shared.ts";

// Coding agents create git worktrees here; each holds a full copy of the repo whose stale source would
// otherwise be linted, formatted, and (via Vitest's file discovery) test-run. Ignore both the bare and
// `.claude/`-nested locations across every tool.
const WORKTREE_IGNORE = ["**/.worktrees/**", "**/.claude/worktrees/**"];
const fileLines = fileLineLint(readFileLinePolicy());

const config: UserConfig = mergeConfig(
  baseConfig,
  defineConfig({
    plugins: [vue()],
    staged: {
      "*": [
        "vp exec eslint --config docs/eslint.config.mjs --max-warnings 0 --no-warn-ignored",
        "vp check --fix",
      ],
    },
    // Vitest replaces (not merges) `exclude`, so keep its defaults and add the worktree copies.
    test: {
      // Toolchain subprocess probes also run under coverage on shared runners.
      testTimeout: 20_000,
      css: true,
      server: { deps: { inline: ["vitepress-plugin-banner"] } },
      // Match the root runner to `vp run test`, including docs tests outside package test directories.
      include: [
        "**/tests/**/*.test.?(c|m)[jt]s?(x)",
        "docs/tests/**/*.test.?(c|m)[jt]s?(x)",
        "scripts/**/*.test.?(c|m)[jt]s",
      ],
      exclude: [...configDefaults.exclude, ...WORKTREE_IGNORE],
      coverage: {
        provider: "v8",
        autoAttachSubprocess: true,
        include: [
          "packages/*/{src,bin}/**/*.{ts,tsx,mts,cts,js,jsx,mjs,cjs}",
          "{emitters,generators,plugins}/*/src/**/*.{ts,tsx,mts,cts,js,jsx,mjs,cjs}",
          "servers/*/{src,scripts}/**/*.{ts,tsx,mts,cts,js,jsx,mjs,cjs}",
          "syntaxes/*/*/{src,scripts}/**/*.{ts,tsx,mts,cts,js,jsx,mjs,cjs}",
          "docs/{.vitepress,scripts}/**/*.{ts,tsx,mts,cts,js,jsx,mjs,cjs,vue}",
          "{scripts,benchmarks}/**/*.{ts,tsx,mts,cts,js,jsx,mjs,cjs}",
          "{packages,emitters,generators,plugins,servers}/*/vite.config.ts",
          "syntaxes/*/*/vite.config.ts",
          "docs/vite.config.ts",
          "*.{ts,mts,cts,js,mjs,cjs}",
        ],
        exclude: [
          "**/*.d.ts",
          "**/*.{test,bench}.{ts,tsx,mts,cts,js,jsx,mjs,cjs}",
          "**/tests/**",
          "**/node_modules/**",
          "**/dist/**",
          "docs/.vitepress/cache/**",
          "docs/.vitepress/.temp/**",
          "**/generated/**",
          "**/fixtures/**",
          "**/examples/**",
          "**/vendor/**",
          ...WORKTREE_IGNORE,
        ],
        reporter: ["text", "html", "json", "json-summary", "lcovonly"],
        reportsDirectory: ".coverage-reports",
        clean: true,
        thresholds: {
          statements: 94,
          branches: 90,
          functions: 97,
          lines: 96,
          perFile: { statements: 85, branches: 85, functions: 85, lines: 85 },
        },
      },
    },
    // Generated files whose exact bytes are owned elsewhere, so oxfmt must not touch them:
    //   - CHANGELOG.md — Changesets at release time; its markdown
    //     (e.g. `⚠️  ` after a breaking-change entry) doesn't match oxfmt and would fail the release Gate.
    //   - **/cssdoc.schema.json — the JSON Schema mirrors written by scripts/generation/sync-schema.mts from the
    //     `cssDocSchema` source of truth; oxfmt would collapse arrays and break the byte-exact drift check.
    //   - packages/config/src/generated/model-1.0.schema.json — a byte-exact frozen schema mirror.
    //   - scripts/generation/sync-schema.d.ts — unused, but tsgo's experimental type-aware lint pass re-emits it as a
    //     side effect of type-checking the config package test's relative import, ignoring `noEmit`.
    fmt: {
      ignorePatterns: [
        "CHANGELOG.md",
        "docs/releases/**",
        "docs/current/**",
        "docs/archive/**",
        "docs/next/api/packages/**",
        "docs/stable/api/packages/**",
        "fixtures/migration/0.19/runtime.js",
        "**/cssdoc.schema.json",
        "packages/config/src/generated/model-1.0.schema.json",
        "packages/core/src/generated/model-schema.ts",
        "packages/providers/src/generated/css-syntax.ts",
        "packages/providers/src/generated/css-spec-links.ts",
        "packages/spec/src/generated/html-elements.ts",
        "plugins/stylelint/src/index.d.ts",
        "scripts/generation/sync-schema.d.ts",
        ...WORKTREE_IGNORE,
      ],
      // VS Code's JSONC validation flags trailing commas in this tool configuration.
      overrides: [
        {
          files: ["docs/.markdownlint-cli2.jsonc"],
          options: { trailingComma: "none" },
        },
      ],
    },
    lint: {
      // These declarations are generated and formatter-ignored; lint their source instead.
      ignorePatterns: [
        "plugins/stylelint/src/index.d.ts",
        "packages/core/src/generated/model-schema.ts",
        "packages/providers/src/generated/css-syntax.ts",
        "packages/providers/src/generated/css-spec-links.ts",
        "packages/spec/src/generated/html-elements.ts",
        "fixtures/consumers/**",
        "fixtures/migration/0.19/runtime.js",
        "docs/releases/**",
        "docs/current/**",
        "docs/archive/**",
        "docs/next/api/packages/**",
        "docs/stable/api/packages/**",
        ...WORKTREE_IGNORE,
      ],
      jsPlugins: [
        { name: "vite-plus", specifier: "vite-plus/oxlint-plugin" },
        { name: "tsdoc", specifier: "eslint-plugin-tsdoc" },
        // Per-tag mandates aren't applicability-aware; tsdoc.json owns the allowed tag vocabulary.
        { name: "tsdoc-public", specifier: "eslint-plugin-tsdoc-require-2" },
        { name: "tsdoc-internal", specifier: "./scripts/quality/oxlint-tsdoc-internal.mts" },
      ],
      rules: { "vite-plus/prefer-vite-plus-imports": "error", "max-lines": fileLines.rule },
      overrides: [
        {
          files: ["docs/**"],
          ...docsLint,
        },
        {
          // TSDoc enforcement on source TypeScript: every exported declaration needs a doc comment and
          // comments must be valid TSDoc (honouring tsdoc.json). Both rules are comment/syntax-only.
          files: ["**/*.ts", "**/*.tsx", "**/*.mts", "**/*.cts"],
          excludeFiles: [
            "**/*.test.ts",
            "**/*.test.tsx",
            "**/*.test.mts",
            "**/*.test.cts",
            "**/*.spec.ts",
            "**/*.spec.tsx",
            "**/*.spec.mts",
            "**/*.spec.cts",
            "**/tests/**",
            "**/generated/**",
            "**/dist/**",
            "**/*.d.ts",
            "**/*.config.ts",
            "**/*.base.ts",
          ],
          rules: {
            "tsdoc/syntax": "error",
            "tsdoc-public/require": "error",
            "tsdoc-internal/require": ["warn", { exportMode: "non-exported" }],
            "jsdoc/check-access": "error",
            "jsdoc/check-property-names": "error",
            "jsdoc/empty-tags": "error",
            "jsdoc/implements-on-classes": "error",
            "jsdoc/no-defaults": "error",
            "jsdoc/require-param": ["error", { ignoreWhenAllParamsMissing: true }],
            "jsdoc/require-param-description": "error",
            "jsdoc/require-param-name": "error",
            "jsdoc/require-property": "error",
            "jsdoc/require-property-description": "error",
            "jsdoc/require-property-name": "error",
            // TypeScript supplies property types just as it supplies parameter and return types.
            "jsdoc/require-property-type": "off",
            "jsdoc/require-returns-description": "error",
            "jsdoc/require-yields": "error",
          },
        },
        ...fileLines.overrides,
      ],
    },
    // Repo orchestration lives here as `vp run <task>` tasks (invoked by CI and locally) rather than in
    // package.json scripts. The root isn't a workspace member, so a task named `build` running
    // `vp run -r build` recurses over the member packages only — no self-recursion.
    run: {
      cache: true,
      tasks: {
        setup: { cache: false, command: "vp config" },
        build: { cache: false, command: "vp run -r build" },
        "lint:json": {
          cache: false,
          command: 'vp exec eslint --config eslint.config.mjs --max-warnings 0 "**/*.{json,jsonc}"',
        },
        // Verify generated capture types before lint/type-checking their consumers.
        check: {
          cache: false,
          command:
            "node scripts/docs/check-docs-snapshots.mts && vp run sync:regex:check && vp run sync:webref:check && vp run check:fallow && vp check && vp run lint:json && vp run docs:lint && node scripts/generation/sync-model-schema.mts --check && node scripts/generation/sync-legacy-model-schema.mts --check && vp run type-check && node scripts/generation/sync-schema.mts --check && node scripts/editor/sync-zed-version.mts --check && node scripts/docs/sync-docs-version.mts --check && node scripts/editor/sync-vscode-version.mts --check",
        },
        "type-check": { cache: false, command: "tsc --noEmit && vp run --no-cache -r type-check" },
        "sync:schema": { cache: false, command: "node scripts/generation/sync-schema.mts" },
        "sync:regex": { cache: false, command: "node scripts/generation/sync-regex.mts" },
        "sync:regex:check": {
          cache: false,
          command: "node scripts/generation/sync-regex.mts --check",
        },
        "sync:webref": { cache: false, command: "node scripts/generation/sync-webref.mts" },
        "sync:webref:check": {
          cache: false,
          command: "node scripts/generation/sync-webref.mts --check",
        },
        "fallow:report": {
          cache: false,
          command:
            "node scripts/quality/check-fallow-health-inputs.mts && mkdir -p .fallow-reports && vp exec fallow --format json --quiet --no-cache > .fallow-reports/full.json",
        },
        "fallow:health:report": {
          cache: false,
          command:
            "node scripts/quality/check-fallow-health-inputs.mts && vp exec fallow health --report-only --no-cache",
        },
        "fallow:audit": {
          cache: false,
          command:
            "node scripts/quality/check-fallow-health-inputs.mts && node scripts/quality/fallow-audit.mts",
        },
        "fallow:staged": {
          cache: false,
          command:
            "node scripts/quality/check-fallow-health-inputs.mts && node scripts/quality/fallow-audit.mts --staged",
        },
        "fallow:type-aware": {
          cache: false,
          command:
            "vp exec fallow dead-code --type-aware --workspace @cssdoc/core,@cssdoc/regex,@cssdoc/index,@cssdoc/providers,@cssdoc/language-server,@cssdoc/typedoc,@cssdoc/eslint-plugin,@cssdoc/stylelint-plugin,@cssdoc/docs --type-aware-project packages/core/tsconfig.json --type-aware-project packages/regex/tsconfig.json --type-aware-project packages/index/tsconfig.json --type-aware-project packages/providers/tsconfig.json --type-aware-project servers/language-server/tsconfig.json --type-aware-project plugins/typedoc/tsconfig.json --type-aware-project plugins/eslint/tsconfig.json --type-aware-project plugins/stylelint/tsconfig.json --type-aware-project docs/.vitepress/tsconfig.json --type-aware-project docs/tsconfig.typedoc.json --format json --quiet --no-cache",
        },
        "fallow:similar": {
          cache: false,
          command:
            "vp exec fallow similar-code --file packages/core/src/grammar.ts --file packages/core/src/reference.ts --file packages/providers/src/index.ts --top 6 --format json --quiet --no-cache",
        },
        "fallow:css": {
          cache: false,
          command:
            "vp exec fallow health --css --workspace @cssdoc/docs --report-only --format json --quiet --no-cache",
        },
        "fallow:security": {
          cache: false,
          command: "vp exec fallow security --format json --quiet --no-cache",
        },
        "fallow:flags": {
          cache: false,
          command: "vp exec fallow flags --format json --quiet --no-cache",
        },
        "fallow:runtime": {
          cache: false,
          command:
            "node scripts/quality/check-fallow-health-inputs.mts && node scripts/quality/fallow-runtime.mts",
        },
        "fallow:runtime:classify": {
          cache: false,
          command:
            "vp exec fallow health --report-only --format json --quiet --no-cache --runtime-coverage",
        },
        "fallow:mutation:plan": {
          cache: false,
          command: "vp run @cssdoc/core#fallow:mutation:plan",
        },
        "fallow:mutation": {
          cache: false,
          command: "vp run @cssdoc/core#fallow:mutation",
        },
        "check:fallow:health": {
          cache: false,
          command:
            'node scripts/quality/check-fallow-health-inputs.mts && echo "Graph-only CRAP scores are estimates; run vp run fallow:health:report for details." && vp exec fallow health --complexity --min-score 85 --min-severity moderate --summary --no-cache',
        },
        "check:fallow": {
          cache: false,
          command:
            "vp exec fallow dead-code --fail-on-findings --no-cache && vp exec fallow dead-code --production --fail-on-findings --no-cache && vp exec fallow architecture --fail-on-findings --no-cache && vp exec fallow duplication --fail-on-findings --no-cache && node scripts/quality/check-file-lines.mts && vp run check:fallow:health",
        },
        test: {
          cache: false,
          command: "vp test docs/tests scripts && vp run -r test",
        },
        "test:coverage": {
          cache: false,
          command:
            "node scripts/coverage/collect-coverage.mts && node scripts/coverage/summarize-coverage.mts",
        },
        "coverage:staged": {
          cache: false,
          command: "node scripts/coverage/check-diff-coverage.mts",
        },
        "coverage:pr": {
          cache: false,
          command: "node scripts/coverage/check-diff-coverage.mts --base",
        },
        "coverage:ratchet": {
          cache: false,
          command: "node scripts/coverage/check-coverage-ratchet.mts",
        },
        "fallow:health:measured": {
          cache: false,
          command: [
            "vp run test:coverage",
            "vp run coverage:ratchet",
            "node scripts/quality/check-fallow-health-inputs.mts && vp exec fallow health --report-only --coverage .coverage-reports/coverage-final.json --format json --quiet --no-cache > .coverage-reports/fallow-measured.json && vp exec fallow health --production --report-only --coverage .coverage-reports/coverage-final.json --format json --quiet --no-cache > .coverage-reports/fallow-measured-production.json && vp exec fallow health --production --report-only --coverage .coverage-reports/coverage-final.json --complexity --no-cache",
          ],
        },
        bench: {
          cache: false,
          command: [
            "vp run build",
            'CSSDOC_BENCH_REPORT_DIR="$(node scripts/benchmark/prepare-benchmark-results.mts)" && export CSSDOC_BENCH_REPORT_DIR && vp test bench --run --no-file-parallelism --config vite.bench.config.ts --reporter=json --outputFile="$CSSDOC_BENCH_REPORT_DIR/vitest.json" && node scripts/benchmark/benchmark-metadata.mts',
          ],
        },
        "bench:docker": { cache: false, command: "sh benchmarks/docker/run.sh" },
        "bench:docker:dirty": {
          cache: false,
          command: "sh benchmarks/docker/run.sh --allow-dirty",
        },
        "check:publish": {
          cache: false,
          command: "node scripts/release/check-npm-candidates.mts",
        },
        "smoke:consumer": { cache: false, command: "node scripts/package/smoke-consumer.mts" },
        "artifacts:npm": { cache: false, command: "node scripts/release/npm-candidates.mts" },
        "artifacts:docs": { cache: false, command: "node scripts/release/docs-candidate.mts" },
        "artifacts:seal": { cache: false, command: "node scripts/release/seal-release-assets.mts" },
        "artifacts:consume": {
          cache: false,
          command: "node scripts/release/consume-release-assets.mts",
        },
        "artifacts:authorize": { cache: false, command: "node scripts/release/ci-provenance.mts" },
        "artifacts:check-tag": {
          cache: false,
          command: "node scripts/release/check-release-tag.mts",
        },
        "release:dispatch-plan": {
          cache: false,
          command: "node scripts/release/dispatch-plan.mts",
        },
        "release:check-version-pr": {
          cache: false,
          command: "node scripts/release/check-version-pr.mts",
        },
        "release:check-sync-pr": {
          cache: false,
          command: "node scripts/release/check-sync-pr.mts",
        },
        "release:check-previous": {
          cache: false,
          command: "node scripts/release/check-previous-release.mts",
        },
        "release:version-candidate": {
          cache: false,
          command: "node scripts/release/version-candidate.mts",
        },
        "release:write-version-pr": {
          cache: false,
          command: "node scripts/release/write-version-pr.mts",
        },
        "release:sync-authorize": {
          cache: false,
          command: "node scripts/release/sync-authorization.mts authorize",
        },
        "release:sync-prepare": {
          cache: false,
          command: "node scripts/release/sync-authorization.mts prepare",
        },
        "release:write-sync-pr": {
          cache: false,
          command: "node scripts/release/write-reconciliation-pr.mts",
        },
        "smoke:consumer:prepacked": {
          cache: false,
          command: "node scripts/package/smoke-consumer.mts --prepacked",
        },
        changeset: { cache: false, command: "changeset" },
        "changeset:status": { cache: false, command: "changeset status" },
        "changeset:check": { cache: false, command: "node scripts/release/check-changesets.mts" },
        ready: {
          cache: false,
          command:
            "vp run build && vp run check && vp run fallow:health:measured && vp run artifacts:npm && vp run check:publish && vp run smoke:consumer:prepacked && vp run docs:build",
        },
        "docs:dev": { cache: false, command: "vp run @cssdoc/docs#docs:dev" },
        "docs:preview:start": {
          cache: false,
          command: "node docs/scripts/authoring-source.mts",
        },
        "docs:lint": { cache: false, command: "vp run @cssdoc/docs#lint:markdown" },
        "docs:build": { cache: false, command: "vp run @cssdoc/docs#docs:build" },
        "docs:snapshot": {
          cache: false,
          command: "node scripts/docs/sync-docs-version.mts --snapshot",
        },
        "docs:snapshot:accept": {
          cache: false,
          command: "node scripts/docs/docs-snapshot-hash.mts --accept",
        },
        "docs:preview": { cache: false, command: "vp run @cssdoc/docs#docs:preview" },
        release: {
          cache: false,
          command: "node scripts/release/prepare-release.mts",
        },
        publish: {
          cache: false,
          command: "node scripts/release/publish-release.mts",
        },
        "publish:dry": {
          cache: false,
          command: "node scripts/release/publish-release.mts --dry-run",
        },
        "ext:package": { cache: false, command: "vp run --filter cssdoc-vscode package" },
        "ext:test:vsix": { cache: false, command: "vp run --filter cssdoc-vscode test:vsix" },
        "ext:package:preview": {
          cache: false,
          command: "vp run --filter cssdoc-vscode package:preview",
        },
        "zed:package": { cache: false, command: "bash scripts/editor/package-zed.sh" },
      },
    },
  }),
);
export default config;
