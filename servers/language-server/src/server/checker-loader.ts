import { API } from "typescript/sync";

/** Creates the synchronous TypeScript 7 compiler API client. */
export function loadTypeScriptApi(): API {
  return new API({ cwd: process.cwd() });
}
