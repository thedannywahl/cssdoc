import { resolve } from "node:path";

import { currentVsixTarget, vsixFilename } from "../../../../../scripts/release/vsix-targets.mts";
import { checkVsix } from "../check-vsix.mts";

await checkVsix(resolve(process.argv[2] ?? vsixFilename(currentVsixTarget())));
