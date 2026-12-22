import { API } from "typescript/sync";

import { CheckerProjects } from "../src/server/checker-projects.ts";

export function createCheckerProjectsFixture(
  directory: string,
  report: (message: string) => void,
  rootFor: (path: string) => string | undefined = () => directory,
  watchExternal?: () => void,
): CheckerProjects {
  const api = new API({ cwd: directory });
  return new CheckerProjects(() => api, rootFor, report, watchExternal);
}
