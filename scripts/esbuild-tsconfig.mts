import tsconfig from "../tsconfig.base.json" with { type: "json" };

/** Preserve shared compiler settings while esbuild doesn't recognize the ES2026 target. */
export const esbuildTsconfig: typeof tsconfig = {
  ...tsconfig,
  compilerOptions: { ...tsconfig.compilerOptions, target: "esnext" },
};
