import { expect, test } from "vite-plus/test";

import type { CssDocEntry } from "../../packages/core/src/model.ts";
import { parseCssDocs } from "../../packages/core/src/parse.ts";
import { INHERITED_PRIVATE_EXAMPLE_CSS, PRIVATE_TARGETED_REMARK_CSS } from "./render-fixtures.ts";

function expectPrivateContent(
  publicOutput: string,
  privateOutput: string,
  content: readonly string[],
): void {
  for (const item of content) {
    expect(publicOutput).not.toContain(item);
    expect(privateOutput).toContain(item);
  }
}

export function expectPrivateLinkOutput(
  render: (includePrivate: boolean) => string,
  publicLink: string,
  privateMarker: string,
  privateLink: string,
): void {
  const publicOutput = render(false);
  const privateOutput = render(true);

  expect(publicOutput).toContain(publicLink);

  expectPrivateContent(publicOutput, privateOutput, [privateMarker]);

  expect(privateOutput).toContain(privateLink);
}

function expectPrivateTargetedRemark(
  render: (includePrivate: boolean) => string,
  publicRemark: string,
): void {
  const publicOutput = render(false);
  const privateOutput = render(true);

  expect(publicOutput).toContain(publicRemark);

  expectPrivateContent(publicOutput, privateOutput, ["Private migration detail."]);

  expect(publicOutput.match(/Replace old variant\./gu)).toHaveLength(1);
}

export function testInheritedPrivateExample(
  render: (entry: CssDocEntry, includePrivate: boolean) => string,
): void {
  test("inherited private examples stay hidden unless private rendering is enabled", () => {
    expect.hasAssertions();

    const child = parseCssDocs(INHERITED_PRIVATE_EXAMPLE_CSS).find(({ name }) => name === "child");
    if (child === undefined) throw new Error("Missing inherited private example fixture");

    expectPrivateContent(render(child, false), render(child, true), [
      "Secret",
      "Secret summary.",
      "Secret example.",
    ]);
  });
}

export function testPrivateTargetedRemark(
  render: (entry: CssDocEntry, includePrivate: boolean) => string,
  publicRemark: string,
): void {
  test("targeted remarks render once without private prose leakage", () => {
    expect.hasAssertions();

    const [entry] = parseCssDocs(PRIVATE_TARGETED_REMARK_CSS);
    if (entry === undefined) throw new Error("Missing targeted remarks fixture");

    expectPrivateTargetedRemark((includePrivate) => render(entry, includePrivate), publicRemark);
  });
}
