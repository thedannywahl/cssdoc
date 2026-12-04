import { expect, test } from "vite-plus/test";

import { projectPrivateLinks } from "../../src/prose/links.ts";

test("projects adjacent private links while preserving public, invalid, URL, and code text", () => {
  const text = [
    "{@link secret | First}{@link secret} {@link visible}",
    '{@link url("https://example.com") | External} {@link 123}',
    "```css\n{@link secret}\n```",
  ].join("\n");
  const projected = projectPrivateLinks(text, "plain", (reference) =>
    reference.name === "secret" ? "private" : "public",
  );

  expect(projected.unavailable).toBe(false);
  expect(projected.fragments.slice(0, 2)).toEqual([
    { kind: "literal", text: "First" },
    { kind: "literal", text: "reference" },
  ]);
  expect(projected.fragments.at(-1)?.text).toContain("{@link visible}");
  expect(projected.fragments.at(-1)?.text).toContain("{@link 123}");
  expect(projected.fragments.at(-1)?.text).toContain("```css\n{@link secret}\n```");
});
