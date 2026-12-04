import { CssDocConfigFile, loadProject } from "@cssdoc/config";
import { buildCssApi } from "@cssdoc/markdown";

const project = loadProject(CssDocConfigFile.loadFile("cssdoc.json"));
buildCssApi({ project, outDir: "generated/css" });
