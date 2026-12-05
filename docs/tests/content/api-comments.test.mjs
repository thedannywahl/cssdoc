import { fileURLToPath } from "node:url";

import { Application, ReflectionKind } from "typedoc";
import { expect, test } from "vite-plus/test";

// TypeDoc's broad Property validation also walks hundreds of inferred RULE_CATALOG data keys.
// Their prose belongs to @cssdoc/rules/docs. Check declaration comments through TypeDoc and named
// public interface/class members here, without requiring duplicated comments for every data cell.
test("published class and interface members have documentation", async () => {
  const app = await Application.bootstrapWithPlugins({
    options: fileURLToPath(new URL("../../typedoc.json", import.meta.url)),
    logLevel: "Error",
  });
  const project = await app.convert();

  expect(project).toBeDefined();

  const undocumented = [];
  let checked = 0;
  for (const member of project.getReflectionsByKind(ReflectionKind.Property)) {
    if (!member.parent?.kindOf(ReflectionKind.Class | ReflectionKind.Interface)) continue;
    const identity = project.getSymbolIdFromReflection(member);
    if (!identity?.packageName.startsWith("@cssdoc/")) continue;
    checked++;
    if (!member.hasComment()) undocumented.push(member.getFriendlyFullName());
  }

  expect(checked).toBeGreaterThan(300);
  expect(undocumented).toEqual([]);
}, 30_000);
