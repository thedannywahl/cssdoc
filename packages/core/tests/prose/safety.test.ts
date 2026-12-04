import { expect, test } from "vite-plus/test";

import { resolveEntryDestination } from "../../src/index.ts";
import { projectPrivateLinks } from "../../src/prose.ts";
import { safeProseUrl } from "../../src/prose/url.ts";

test("destination keys distinguish source and provider scopes", () => {
  const destinations = {
    'source("src/a.css")::component:button': "source-a",
    'provider(ui, "src/a.css")::component:button': "provider-a",
    "component:button": "default",
  };
  const entry = { name: "button", kind: "component" as const, source: { file: "src/a.css" } };

  expect(resolveEntryDestination(entry, destinations)).toBe("source-a");
  expect(resolveEntryDestination({ ...entry, source: { file: "src/b.css" } }, destinations)).toBe(
    "default",
  );
  expect(resolveEntryDestination(entry, destinations, { providerId: "ui" })).toBe("provider-a");
  expect(resolveEntryDestination(entry, destinations, { providerId: "other" })).toBe("button");
  expect(resolveEntryDestination({ name: "button", kind: "component" }, destinations)).toBe(
    "default",
  );
});

test("destination lookup reflects changed mappings and insertion order across repeated calls", () => {
  const entry = { name: "button", kind: "component" as const };
  const destinations: Record<string, string> = {
    "component:button#part(.icon)": "not-a-record",
    "component:button": "first",
    button: "second",
  };

  expect(resolveEntryDestination(entry, destinations)).toBe("first");

  destinations["component:button"] = "updated";

  expect(resolveEntryDestination(entry, destinations)).toBe("updated");

  delete destinations["component:button"];

  expect(resolveEntryDestination(entry, destinations)).toBe("second");

  delete destinations.button;

  expect(resolveEntryDestination(entry, destinations)).toBe("button");
});

test("URL safety handles supplementary characters and rejects control characters", () => {
  expect(safeProseUrl("https://example.com/😀")).toBe(true);
  expect(safeProseUrl("https://example.com/😀\u007F")).toBe(false);
  expect(safeProseUrl("https://example.com/😀\u009F")).toBe(false);
});

test("URL safety allows safe relative destinations and restricts images to HTTP(S)", () => {
  expect(safeProseUrl("./image.png", true)).toBe(true);
  expect(safeProseUrl("mailto:author@example.com")).toBe(true);
  expect(safeProseUrl("mailto:author@example.com", true)).toBe(false);
  expect(safeProseUrl("//example.com/image.png", true)).toBe(false);
  expect(safeProseUrl(String.raw`\\example.com/image.png`, true)).toBe(false);
});

test("private-link projection preserves literal labels and protected code", () => {
  const text = [
    String.raw`😀 {@link private-record | *Label*\|safe\}} and {@link private-record}`,
    '{@link public-record} {@link unknown} {@link url("https://example.com") | External}',
    "`{@link private-record}`",
    "```css",
    "{@link private-record}",
    "```",
  ].join("\n\n");
  const projection = projectPrivateLinks(text, "markdown", (reference) =>
    reference.name === "private-record"
      ? "private"
      : reference.name === "public-record"
        ? "public"
        : "unavailable",
  );

  expect(projection.unavailable).toBe(true);
  expect(projection.fragments.filter((fragment) => fragment.kind === "literal")).toEqual([
    { kind: "literal", text: "*Label*|safe}" },
    { kind: "literal", text: "reference" },
  ]);
  expect(
    projection.fragments
      .filter((fragment) => fragment.kind === "prose")
      .map((f) => f.text)
      .join(""),
  ).toContain("`{@link private-record}`");
  expect(
    projection.fragments
      .filter((fragment) => fragment.kind === "prose")
      .map((f) => f.text)
      .join(""),
  ).toContain("```css\n\n{@link private-record}\n\n```");
  expect(text).toContain("{@link private-record |");
});
