import { writeFileSync } from "node:fs";
import { join } from "node:path";

import { expect, test } from "vite-plus/test";

import { reviewLegacyParents } from "../../src/migration/parent-review.ts";
import { sha256, type CssDocConfigMigrationFile } from "../../src/migration/report.ts";
import { withProject } from "./project.ts";

function review(root: string, file: CssDocConfigMigrationFile) {
  return reviewLegacyParents(
    root,
    { reportVersion: 1, sourceVersion: "0.20.x", targetVersion: "1.0", files: [file] },
    [{ file, state: "written" }],
  ).files[0];
}

test("reports inputs changed or removed before inherited config review", () => {
  withProject((root) => {
    const file: CssDocConfigMigrationFile = {
      path: "cssdoc.json",
      status: "migrated",
      beforeSha256: sha256("{}"),
      afterSha256: sha256('{"configVersion":1}'),
      issues: [],
    };

    expect(review(root, file)?.issues).toContainEqual(
      expect.objectContaining({ code: "file-read-failed" }),
    );

    writeFileSync(join(root, file.path), '{"configVersion":1,"changed":true}');

    expect(review(root, file)?.issues).toContainEqual(
      expect.objectContaining({ code: "file-changed" }),
    );
  });
});

test("reports cyclic inherited configuration rather than accepting it", () => {
  withProject((root) => {
    const source = '{"configVersion":1,"extends":["./parent.json"]}';
    writeFileSync(join(root, "cssdoc.json"), source);
    writeFileSync(join(root, "parent.json"), '{"configVersion":1,"extends":["./cssdoc.json"]}');
    const file: CssDocConfigMigrationFile = {
      path: "cssdoc.json",
      status: "unchanged",
      beforeSha256: sha256(source),
      afterSha256: sha256(source),
      issues: [],
    };

    expect(
      review(root, file)
        ?.issues.map((issue) => issue.reason)
        .join("\n"),
    ).toContain("Circular config extends");
  });
});

test("reports shared legacy ancestors only once and preserves unrelated issues", () => {
  withProject((root) => {
    const source = '{"configVersion":1,"extends":["./a.json","./b.json"]}';
    const reference = '{"configVersion":1,"extends":["./legacy.json"]}';
    writeFileSync(join(root, "cssdoc.json"), source);
    writeFileSync(join(root, "a.json"), reference);
    writeFileSync(join(root, "b.json"), reference);
    writeFileSync(join(root, "legacy.json"), "{}");
    const file: CssDocConfigMigrationFile = {
      path: "cssdoc.json",
      status: "needs-review",
      beforeSha256: sha256(source),
      afterSha256: sha256(source),
      issues: [{ id: "existing", code: "unsupported-legacy-syntax", reason: "Manual review." }],
    };
    const result = review(root, file);

    expect(result?.issues.map((issue) => issue.reason)).toEqual([
      "Manual review.",
      "Inherited config still needs migration: legacy.json.",
    ]);
  });
});
