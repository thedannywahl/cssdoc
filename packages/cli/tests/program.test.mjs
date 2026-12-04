import { expect, test, vi } from "vite-plus/test";

import { createCssDocProgram, defaultRuntime } from "../src/program.ts";

vi.mock(import("@clack/prompts"), async (importOriginal) => ({
  ...(await importOriginal()),
  intro: vi.fn(),
  outro: vi.fn(),
  cancel: vi.fn(),
  text: vi.fn(),
  confirm: vi.fn(),
}));

test("the default runtime forwards output, exit codes, and prompt operations", async () => {
  const clack = await import("@clack/prompts");
  const out = vi.spyOn(process.stdout, "write").mockReturnValue(true);
  const err = vi.spyOn(process.stderr, "write").mockReturnValue(true);
  const previousExitCode = process.exitCode;
  try {
    defaultRuntime.writeOut("output");
    defaultRuntime.writeErr("error");
    defaultRuntime.setExitCode(7);

    expect(out).toHaveBeenCalledWith("output");
    expect(err).toHaveBeenCalledWith("error");
    expect(process.exitCode).toBe(7);

    defaultRuntime.prompts.intro("intro");
    defaultRuntime.prompts.outro("outro");
    defaultRuntime.prompts.cancel("cancel");
    await defaultRuntime.prompts.text({ message: "path" });
    await defaultRuntime.prompts.confirm({ message: "fix" });

    expect(clack.intro).toHaveBeenCalledWith("intro");
    expect(clack.outro).toHaveBeenCalledWith("outro");
    expect(clack.cancel).toHaveBeenCalledWith("cancel");
    expect(clack.text).toHaveBeenCalledWith({ message: "path" });
    expect(clack.confirm).toHaveBeenCalledWith({ message: "fix" });
  } finally {
    out.mockRestore();
    err.mockRestore();
    process.exitCode = previousExitCode;
  }
});

test("guided lint validates the entered path before running", async () => {
  const clack = await import("@clack/prompts");
  vi.mocked(clack.text).mockImplementation((options) => {
    expect(options.validate(" ")).toBe("Enter a CSS path or glob.");
    expect(options.validate("a.css")).toBeUndefined();

    return Promise.resolve("a.css");
  });
  vi.mocked(clack.confirm).mockResolvedValue(false);
  const lint = vi.fn(() => ({
    exitCode: 0,
    output: "",
    results: [],
    warningCount: 0,
    errorCount: 0,
  }));
  const setExitCode = vi.fn();
  const runtime = {
    ...defaultRuntime,
    stdinIsTTY: true,
    stdoutIsTTY: true,
    lint,
    setExitCode,
  };
  await createCssDocProgram(runtime).parseAsync([], { from: "user" });

  expect(lint).toHaveBeenCalledWith({
    globs: ["a.css"],
    format: "pretty",
    fix: false,
    maxWarnings: -1,
  });
  expect(setExitCode).toHaveBeenCalledWith(0);
});
