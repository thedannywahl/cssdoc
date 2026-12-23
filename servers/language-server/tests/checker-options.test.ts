import { projectCssWithInterpolations } from "@cssdoc/embedded";
import { expect, test, vi } from "vite-plus/test";

import { withCheckerOptions } from "../src/server/checker-options.ts";
import { CheckerProjects } from "../src/server/checker-projects.ts";

test("combines open-document checker results with parser evidence without overriding it", () => {
  const path = "/project/card.ts";
  const source = "const sheet = css`.card--${a} {} .card--${b} {}`;";
  const projection = projectCssWithInterpolations(source, { host: "js" });
  const [first, second] = projection.interpolations;
  const parserValue = { start: first.start, end: first.end, kind: "literal" as const, value: "a" };
  const duplicate = { ...parserValue, value: "wrong" };
  const checkerValue = {
    start: second.start,
    end: second.end,
    kind: "literal" as const,
    value: "b",
  };
  const projects = new CheckerProjects(
    () => {
      throw new Error("Unexpected TypeScript API load");
    },
    () => undefined,
    vi.fn<(message: string) => void>(),
  );
  const resolve = vi.spyOn(projects, "resolve").mockReturnValue([checkerValue, duplicate]);
  const open = new Map([[path, source]]);
  const provider = withCheckerOptions(
    () => ({ resolveInterpolations: () => [parserValue] }),
    projects,
    () => open,
  );
  const options = provider(path);

  expect(options.resolveInterpolations?.(source, projection)).toEqual([parserValue, checkerValue]);

  open.clear();

  expect(options.resolveInterpolations?.(source, projection)).toEqual([parserValue]);
  expect(resolve).toHaveBeenCalledOnce();
  expect(
    withCheckerOptions(
      () => ({}),
      projects,
      () => open,
    )(path),
  ).toEqual({});
});
