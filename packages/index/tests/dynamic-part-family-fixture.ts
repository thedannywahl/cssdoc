import { createIndex } from "@cssdoc/index";

import { dynamicPartFamilyInput } from "../../core/tests/dynamic-part-family-fixture.ts";

export function dynamicPartFamilyIndex(): ReturnType<typeof createIndex> {
  const { css, interpolations } = dynamicPartFamilyInput("/** @component card */");
  return createIndex(css, { interpolations });
}
