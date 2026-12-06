import { resolve } from "node:path";

import { checkVsix } from "../tests/vsix/check-vsix.mts";

await checkVsix(resolve(process.argv[2] ?? "cssdoc.vsix"));
