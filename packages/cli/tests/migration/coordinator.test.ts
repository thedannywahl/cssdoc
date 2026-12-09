import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import {
  migrateConfigFiles,
  migrateConfigText,
  migrateCssDocDirectiveFiles,
  migrateCssDocDirectivesText,
  parseCssDocConfigMigrationReport,
  recordMigrationResolution,
} from "@cssdoc/config/migrate";
import { expect, test } from "vite-plus/test";

import { migrateCombined } from "../../src/migration/coordinator.ts";
import { writeMigrationManifest } from "../../src/migration/manifest.ts";
import { MIGRATION_STATE_PATHS, preflightMigration } from "../../src/migration/preflight.ts";

const runners = {
  migrateConfig: migrateConfigFiles,
  migrateSource: migrateCssDocDirectiveFiles,
};

function withProject(config: string, run: (root: string) => void): void {
  const root = mkdtempSync(join(tmpdir(), "cssdoc-migration-coordinator-"));
  try {
    writeFileSync(join(root, "cssdoc.json"), config);
    writeFileSync(join(root, "entry.css"), "/** @component x\n * @summary Example.\n */\n.x {}\n");
    run(root);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

function options(root: string) {
  return {
    root,
    sourceVersion: "0.20.x" as const,
    configs: ["cssdoc.json"],
    sources: ["*.css"],
    resume: false,
  };
}

test("migrates config before source and safely resumes the completed run", () => {
  withProject('{ "rules": {} }\n', (root) => {
    const first = migrateCombined(options(root), runners);

    expect(first.report.status).toBe("completed");
    expect(first.report.config.status).toBe("completed");
    expect(first.report.source.status).toBe("completed");
    expect(readFileSync(join(root, "cssdoc.json"), "utf8")).toContain('"configVersion": 1');
    expect(existsSync(join(root, MIGRATION_STATE_PATHS.manifest))).toBe(true);

    const resumed = migrateCombined(
      { ...options(root), configs: [], sources: [], resume: true },
      runners,
    );

    expect(resumed.report.status).toBe("completed");
    expect(resumed.report.config.changedFiles).toBe(0);
    expect(resumed.report.source.changedFiles).toBe(0);
    expect(() => migrateCombined(options(root), runners)).toThrow("state already exists");
  });
});

test("runs only the explicitly selected phase", () => {
  withProject('{ "rules": {} }\n', (root) => {
    const result = migrateCombined({ ...options(root), sources: [] }, runners);

    expect(result.report.status).toBe("completed");
    expect(result.report.config.status).toBe("completed");
    expect(result.report.source.status).toBe("not-selected");
  });
  withProject('{"configVersion":1}\n', (root) => {
    const result = migrateCombined({ ...options(root), configs: [] }, runners);

    expect(result.report.status).toBe("completed");
    expect(result.report.config.status).toBe("not-selected");
    expect(result.report.source.status).toBe("completed");
  });
});

test("blocks source for config review and resumes after recording its resolution", () => {
  withProject('{ "render": { "sectionOrder": ["demo"] } }\n', (root) => {
    const before = readFileSync(join(root, "entry.css"), "utf8");
    const first = migrateCombined(options(root), runners);

    expect(first.report.status).toBe("needs-review");
    expect(first.report.config.status).toBe("needs-review");
    expect(first.report.source.status).toBe("blocked");
    expect(readFileSync(join(root, "entry.css"), "utf8")).toBe(before);
    expect(existsSync(join(root, MIGRATION_STATE_PATHS.sourceJournal))).toBe(false);

    const configReport = parseCssDocConfigMigrationReport(
      readFileSync(join(root, MIGRATION_STATE_PATHS.configReport), "utf8"),
    );
    writeFileSync(join(root, "cssdoc.json"), '{"configVersion":1}');
    writeFileSync(
      join(root, "resolution.json"),
      JSON.stringify({
        path: "cssdoc.json",
        resolvedIssueIds: configReport.files[0]?.issues.map(({ id }) => id),
        issueRanges: {},
      }),
    );
    recordMigrationResolution({ root, resolutionPath: "resolution.json" });
    const resumed = migrateCombined(
      { ...options(root), configs: [], sources: [], resume: true },
      runners,
    );

    expect(resumed.report.status).toBe("completed");
    expect(resumed.report.source.status).toBe("completed");
  });
});

test("retains config completion when source fails and starts the unstarted phase on resume", () => {
  withProject('{ "rules": {} }\n', (root) => {
    const first = migrateCombined(options(root), {
      ...runners,
      migrateSource: () => {
        throw new Error("interrupted source");
      },
    });

    expect(first.report.status).toBe("failed");
    expect(first.report.config.status).toBe("completed");
    expect(first.report.source.status).toBe("failed");
    expect("failure" in first && first.failure).toEqual(new Error("interrupted source"));
    expect(existsSync(join(root, MIGRATION_STATE_PATHS.sourceJournal))).toBe(false);

    const resumed = migrateCombined(
      { ...options(root), configs: [], sources: [], resume: true },
      runners,
    );

    expect(resumed.report.status).toBe("completed");
    expect(resumed.report.source.status).toBe("completed");
  });
});

test.each(["config", "source"] as const)(
  "recovers a pending %s journal without restarting the other phase",
  (phase) => {
    withProject('{ "rules": {} }\n', (root) => {
      const interrupt = () => {
        const path = phase === "config" ? "cssdoc.json" : "entry.css";
        const source = readFileSync(join(root, path), "utf8");
        const migrate = phase === "config" ? migrateConfigText : migrateCssDocDirectivesText;
        const file = migrate(source, { sourceVersion: "0.20.x", path }).report.files[0];
        const journal =
          phase === "config"
            ? MIGRATION_STATE_PATHS.configJournal
            : MIGRATION_STATE_PATHS.sourceJournal;
        writeFileSync(
          join(root, journal),
          JSON.stringify({
            journalVersion: 1,
            sourceVersion: "0.20.x",
            targetVersion: "1.0",
            files: [{ file, state: "pending" }],
          }),
        );
        throw new Error("interrupted");
      };
      const first = migrateCombined(options(root), {
        migrateConfig: phase === "config" ? interrupt : runners.migrateConfig,
        migrateSource: phase === "source" ? interrupt : runners.migrateSource,
      });

      expect(first.report.status).toBe("failed");

      const resumed = migrateCombined(
        { ...options(root), configs: [], sources: [], resume: true },
        runners,
      );

      expect(resumed.report.status).toBe("completed");
      expect(resumed.report.config.status).toBe("completed");
      expect(resumed.report.source.status).toBe("completed");
    });
  },
);

test("validates all saved phases before allowing config writes", () => {
  withProject('{ "rules": {} }\n', (root) => {
    const selection = preflightMigration(root, ["cssdoc.json"], ["*.css"]);
    writeMigrationManifest(selection, "0.20.x");
    writeFileSync(join(root, MIGRATION_STATE_PATHS.sourceJournal), "{");
    const before = readFileSync(join(root, "cssdoc.json"), "utf8");

    expect(() =>
      migrateCombined({ ...options(root), configs: [], sources: [], resume: true }, runners),
    ).toThrow("JSON");
    expect(readFileSync(join(root, "cssdoc.json"), "utf8")).toBe(before);
    expect(existsSync(join(root, MIGRATION_STATE_PATHS.configJournal))).toBe(false);
  });
});

test("rejects changed resume selections and stale source state before config writes", () => {
  withProject('{ "rules": {} }\n', (root) => {
    const first = migrateCombined(options(root), runners);

    expect(first.report.status).toBe("completed");

    writeFileSync(join(root, "other.css"), ".other {}");

    expect(() => migrateCombined({ ...options(root), resume: true }, runners)).toThrow(
      "Resume selections do not match",
    );

    const config = readFileSync(join(root, "cssdoc.json"), "utf8");
    writeFileSync(join(root, "entry.css"), ".changed {}");

    expect(() =>
      migrateCombined({ ...options(root), configs: [], sources: [], resume: true }, runners),
    ).toThrow("changed since phase state");
    expect(readFileSync(join(root, "cssdoc.json"), "utf8")).toBe(config);
  });
});
