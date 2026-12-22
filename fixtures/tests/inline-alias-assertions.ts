import { expect } from "vite-plus/test";

export function expectPrivateInlineAlias(
  renderWithoutConfiguration: () => string,
  renderWithConfiguration: () => string,
): void {
  expect(renderWithoutConfiguration).toThrow("supply its active configuration");

  const output = renderWithConfiguration();

  expect(output).toContain("detail");
  expect(output).not.toContain("secret");
}
