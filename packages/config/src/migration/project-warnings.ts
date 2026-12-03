import { dirname, resolve } from "node:path";

import { lintCssDocs, lintOptionsForFile } from "@cssdoc/lint-core";

import { CssDocConfigFile } from "../CssDocConfigFile.ts";
import { migrateCssDocDirectivesText } from "../migration.ts";
import { projectSourceParsing } from "../project/inputs.ts";
import { createProjectLoader, projectLintContext, type CssDocProject } from "../project/load.ts";
import {
  migrationIssue,
  migrationResult,
  sha256,
  type CssDocConfigMigrationFile,
  type CssDocConfigMigrationIssue,
  type CssDocConfigMigrationReport,
} from "./report.ts";
import { sourceRangeForSpan } from "./source.ts";
import type { JournalFile } from "./state-io.ts";

/** Adds a review issue without changing source fingerprints or existing decisions. */
function addReviewIssue(
  file: CssDocConfigMigrationFile,
  reason: string,
): CssDocConfigMigrationFile {
  return {
    ...file,
    status: "needs-review",
    issues: [...file.issues, migrationIssue(file.path, "post-migration-warning", reason)],
  };
}

/** Maps configured warning diagnostics back to the planned source. */
function configuredWarnings(
  source: string,
  file: CssDocConfigMigrationFile,
  config: CssDocConfigFile,
  project: CssDocProject,
  path: string,
): CssDocConfigMigrationIssue[] {
  const context = projectLintContext(project, config, path);
  const { css, parse } = projectSourceParsing(path, source);
  const diagnostics = lintCssDocs(css, { ...lintOptionsForFile(config, path, context), parse });
  return diagnostics
    .filter(({ severity }) => severity === "warning")
    .map((diagnostic) => {
      const range = diagnostic.span && sourceRangeForSpan(source, diagnostic.span);
      if (diagnostic.span && !range) {
        throw new Error(`Cannot map migrated diagnostic ${diagnostic.rule} in ${file.path}.`);
      }
      const existing = file.issues.find(
        (issue) =>
          issue.code === "post-migration-warning" &&
          issue.range?.start === range?.start &&
          issue.range?.end === range?.end &&
          issue.reason.includes(`default 1.0 ${diagnostic.rule} warning;`) &&
          issue.reason.endsWith(diagnostic.message),
      );
      if (existing) return existing;
      return migrationIssue(
        file.path,
        "post-migration-warning",
        `The migrated source has a configured 1.0 ${diagnostic.rule} warning: ${diagnostic.message}`,
        range,
      );
    });
}

/** Reviews one planned source with its governing project. */
function reviewProjectSource(
  item: JournalFile,
  path: string,
  source: string,
  config: CssDocConfigFile,
  project: CssDocProject,
): JournalFile {
  if (project.messages.length > 0) {
    return {
      ...item,
      file: addReviewIssue(
        item.file,
        `Cannot check migrated project: ${project.messages.join(" ")}`,
      ),
    };
  }
  if (!projectLintContext(project, config, path).referenceScopeComplete) {
    return {
      ...item,
      file: addReviewIssue(
        item.file,
        "Cannot check migrated project references: source isn't included in the configured project.",
      ),
    };
  }
  const found = [
    ...item.file.issues.filter(({ code }) => code !== "post-migration-warning"),
    ...configuredWarnings(source, item.file, config, project, path),
  ];
  const issues = [...new Map(found.map((issue) => [issue.id, issue])).values()];
  return {
    ...item,
    file: {
      ...item.file,
      status:
        issues.length > 0
          ? "needs-review"
          : item.file.beforeSha256 === item.file.afterSha256
            ? "unchanged"
            : "migrated",
      issues,
    },
  };
}

/** Reviews planned sources together before their journal is written. */
export function reviewSourceMigrationPlan(
  root: string,
  files: JournalFile[],
  contents: ReadonlyMap<string, string>,
  previousReport: CssDocConfigMigrationReport | undefined,
): JournalFile[] {
  const previous = new Set(previousReport?.files.map(({ path }) => path));
  const incomplete = files.some(({ state }) => state === "needs-review");
  const projects = new Map<string, CssDocProject>();
  const configs = new Map<string, CssDocConfigFile>();
  const loadProject = createProjectLoader();
  return files.map((item) => {
    const path = resolve(root, item.file.path);
    const source = contents.get(path);
    if (source === undefined || previous.has(item.file.path)) return item;
    const folder = dirname(path);
    let config = configs.get(folder);
    if (!config) {
      config = CssDocConfigFile.loadForFolder(folder);
      configs.set(folder, config);
    }
    if (config.fileNotFound) return item;
    if (config.hasErrors) {
      return {
        ...item,
        file: addReviewIssue(
          item.file,
          `Cannot check migrated source against its configuration: ${config.getErrorSummary()}`,
        ),
      };
    }
    if (incomplete) {
      return {
        ...item,
        file: addReviewIssue(
          item.file,
          "Cannot check migrated project references: a selected source couldn't be read.",
        ),
      };
    }
    let project = projects.get(config.filePath);
    if (!project) {
      project = loadProject(config, contents);
      projects.set(config.filePath, project);
    }
    return reviewProjectSource(item, path, source, config, project);
  });
}

/** Source migration with project-aware review after all selected files are planned. */
export const projectSourceMigration: typeof migrateCssDocDirectivesText & {
  reviewPlan: typeof reviewSourceMigrationPlan;
} = Object.assign(
  (
    ...args: Parameters<typeof migrateCssDocDirectivesText>
  ): ReturnType<typeof migrateCssDocDirectivesText> => {
    const [source, options] = args;
    const result = migrateCssDocDirectivesText(...args);
    const previous = options.previousFile;
    if (
      previous &&
      sha256(source) === previous.beforeSha256 &&
      sha256(result.content) === previous.afterSha256
    ) {
      return migrationResult(result.content, options.sourceVersion, previous);
    }
    return result;
  },
  { reviewPlan: reviewSourceMigrationPlan },
);
