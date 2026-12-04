import { CssDocConfigFile, loadProject } from "@cssdoc/config";
import { emitCssApi } from "@cssdoc/typedoc";

const configFile = CssDocConfigFile.loadFile("cssdoc.json");
const tokenIndex = new Map([["--accent", { syntax: "<color>", value: "rebeccapurple" }]]);
emitCssApi({
  outputDirectory: "docs/api",
  project: loadProject(configFile),
  configFile,
  baseHref: "/api/css/",
  resolveToken: (name) => tokenIndex.get(name),
});
