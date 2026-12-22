import { expect, test } from "vite-plus/test";

import { validateJavaScriptCssScan } from "../src/javascript-scanner.ts";

test("validates interpolation and doc-comment delimiters within scanner ranges", () => {
  const source = "/** doc */\ncss`a${x}b`";
  const region = { host: "js" as const, dialect: "css" as const, start: 15, end: 21 };
  const mask = { start: 16, end: 20 };
  const comment = { start: 0, end: 10 };
  const scan = { regions: [region], masks: [mask], comments: [comment] };

  expect(() => validateJavaScriptCssScan(source, scan)).not.toThrow();

  for (const invalid of [
    { ...mask, start: 17 },
    { ...mask, end: 19 },
  ]) {
    expect(() => validateJavaScriptCssScan(source, { ...scan, masks: [invalid] })).toThrow(
      "JavaScript scanner returned invalid interpolation ranges.",
    );
  }
  for (const invalid of [
    { ...comment, start: 1 },
    { ...comment, end: 9 },
  ]) {
    expect(() => validateJavaScriptCssScan(source, { ...scan, comments: [invalid] })).toThrow(
      "JavaScript scanner returned invalid doc-comment ranges.",
    );
  }
});
