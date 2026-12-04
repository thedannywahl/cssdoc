import { parse } from "jsonc-parser";
import { expect, test } from "vite-plus/test";

import { migrateCssDocHostConfigText } from "../../src/migrate.ts";

test.each(["eslint", "stylelint"] as const)(
  "reports removed %s parser-policy options without discarding them",
  (host) => {
    const source = JSON.stringify({
      rules: {
        "cssdoc/valid-doc-comments": [
          host === "eslint" ? "warn" : true,
          { modifierConvention: "rscss", structureIgnore: ["vendor-*"] },
        ],
      },
    });
    const result = migrateCssDocHostConfigText(source, {
      host,
      sourceVersion: "0.20.x",
      path: "config.json",
    });

    expect(result.content).toBe(source);

    const issues = result.report.files[0]?.issues ?? [];

    expect(issues.map(({ reason }) => reason).join("\n")).toContain("ruleOptions.structureIgnore");
    expect(issues.map(({ reason }) => reason).join("\n")).toContain("modifierConvention");
  },
);

test("reports boolean host severities for manual migration", () => {
  const source = JSON.stringify({
    rules: { "cssdoc/valid-doc-comments": [true, { rules: { "missing-summary": false } }] },
  });
  const result = migrateCssDocHostConfigText(source, {
    host: "stylelint",
    sourceVersion: "0.20.x",
    path: ".stylelintrc.json",
  });
  const issue = result.report.files[0]?.issues[0];

  expect(issue?.reason).toContain("boolean severity");
  expect(result.content.slice(issue?.range?.start, issue?.range?.end)).toBe("false");
});

test.each(["eslint", "stylelint"] as const)(
  "migrates static %s rule options and reports unknown settings",
  (host) => {
    const config =
      host === "eslint"
        ? `[
  {
    "files": ["**/*.css"],
    "rules": {
      "cssdoc/valid-doc-comments": ["warn", {
        "rules": {
          "private-member-orphaned": "error",
          "undocumented-modifier": "warn",
          "unknown-modifier": "off"
        }
      }]
    }
  }
]`
        : `{
  "rules": {
    "cssdoc/valid-doc-comments": [true, {
      "rules": {
        "private-member-orphaned": "error",
        "undocumented-modifier": "warn",
        "unknown-modifier": "off"
      }
    }]
  }
}`;
    const result = migrateCssDocHostConfigText(config, {
      host,
      sourceVersion: "0.20.x",
      path: host === "eslint" ? "eslint.config.jsonc" : ".stylelintrc.json",
    });

    expect(result.content).toContain('"restricted-member-outside-structure": "error"');
    expect(result.content).toContain('"undocumented-surface": "warn"');
    expect(result.content).not.toContain('"private-member-orphaned"');
    expect(result.content).not.toContain('"undocumented-modifier"');
    expect(result.report.files[0]?.status).toBe("needs-review");
    expect(result.report.files[0]?.issues[0]?.code).toBe("unsupported-config-setting");
    expect(result.report.files[0]?.issues.slice(1).map((issue) => issue.code)).toEqual(
      host === "eslint" ? ["manual-integration-update"] : [],
    );

    const issue = result.report.files[0]?.issues[0];

    expect(result.content.slice(issue?.range?.start, issue?.range?.end)).toBe('"unknown-modifier"');
  },
);

test.each(["eslint", "stylelint"] as const)(
  "reports removed summary settings in %s tag-scoped host options",
  (host) => {
    const source = JSON.stringify({
      rules: {
        "cssdoc/valid-doc-comments": [
          host === "eslint" ? "warn" : true,
          {
            ruleSeveritiesByTag: {
              summary: { "empty-prose": "error" },
              component: { "record-summary-conflict": "off" },
            },
          },
        ],
      },
    });
    const result = migrateCssDocHostConfigText(source, {
      host,
      sourceVersion: "0.20.x",
      path: host === "eslint" ? "eslint.config.json" : ".stylelintrc.json",
    });

    expect(result.content).toBe(source);

    const issues = result.report.files[0]?.issues ?? [];

    expect(result.report.files[0]?.status).toBe("needs-review");
    expect(issues.some((issue) => issue.reason.includes('"summary"'))).toBe(true);
    expect(issues.some((issue) => issue.reason.includes('"record-summary-conflict"'))).toBe(true);
  },
);

test("reports a removed summary-conflict host rule once", () => {
  const source = JSON.stringify({
    rules: {
      "cssdoc/valid-doc-comments": [true, { rules: { "record-summary-conflict": "error" } }],
    },
  });
  const result = migrateCssDocHostConfigText(source, {
    host: "stylelint",
    sourceVersion: "0.20.x",
    path: ".stylelintrc.json",
  });

  expect(result.content).toBe(source);
  expect(
    result.report.files[0]?.issues.filter((issue) =>
      issue.reason.includes('"record-summary-conflict"'),
    ),
  ).toHaveLength(1);
});

test("reports dynamic host configs without changing their source", () => {
  const source = "export default { rules: buildCssDocRules() };";
  const result = migrateCssDocHostConfigText(source, {
    host: "eslint",
    sourceVersion: "0.20.x",
    path: "eslint.config.js",
  });

  expect(result.content).toBe(source);
  expect(result.report.files[0]).toMatchObject({
    status: "needs-review",
    issues: [expect.objectContaining({ code: "dynamic-host-config" })],
  });
});

test.each([
  {
    host: "eslint",
    path: "eslint.config.json",
    source: `[
  {
    "files": ["src/**/*.css"],
    "rules": {
      "cssdoc/valid-doc-comments": ["error", {
        "rules": { "undocumented-modifier": "warn" }
      }]
    }
  }
]`,
    expected: {
      ruleSeveritiesByTag: {
        modifier: { "undocumented-surface": "warn" },
      },
    },
  },
  {
    host: "stylelint",
    path: ".stylelintrc.json",
    source: `{
  "overrides": [{
    "files": ["src/**/*.css"],
    "rules": {
      "cssdoc/valid-doc-comments": [true, {
        "rules": { "undocumented-part": "error" }
      }]
    }
  }]
}`,
    expected: {
      ruleSeveritiesByTag: {
        part: { "undocumented-surface": "error" },
      },
    },
  },
] as const)(
  "migrates $host host-rule options inside file-scoped config blocks",
  ({ host, path, source, expected }) => {
    const result = migrateCssDocHostConfigText(source, {
      host,
      sourceVersion: "0.20.x",
      path,
    });

    expect(result.report.files[0]?.status).toBe(host === "eslint" ? "needs-review" : "migrated");
    expect(result.report.files[0]?.issues.map((issue) => issue.code)).toEqual(
      host === "eslint" ? ["manual-integration-update"] : [],
    );
    expect(result.content).not.toContain('"undocumented-modifier"');
    expect(result.content).not.toContain('"undocumented-part"');
    expect(parse(result.content)).toMatchObject(
      host === "eslint"
        ? [{ files: ["src/**/*.css"], rules: { "cssdoc/valid-doc-comments": ["error", expected] } }]
        : {
            overrides: [
              {
                files: ["src/**/*.css"],
                rules: { "cssdoc/valid-doc-comments": [true, expected] },
              },
            ],
          },
    );
  },
);

test("reports removed ESLint presets and wrapper references in static configs", () => {
  const source = JSON.stringify({
    extends: ["plugin:cssdoc/strict", "plugin:cssdoc/relaxed"],
    rules: { "cssdoc/valid-doc-comments": "warn" },
  });
  const result = migrateCssDocHostConfigText(source, {
    host: "eslint",
    sourceVersion: "0.20.x",
    path: "eslint.config.json",
  });

  expect(result.report.files[0]?.issues.map((issue) => issue.code)).toEqual([
    "manual-integration-update",
    "manual-integration-update",
    "manual-integration-update",
  ]);
  expect(result.content).toBe(source);
});
