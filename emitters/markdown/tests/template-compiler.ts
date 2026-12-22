import { expect } from "vite-plus/test";
import { compileTemplate } from "vue/compiler-sfc";

export function compileMarkdownTemplate(
  source: string,
  filename = "entry.vue",
  id = "entry",
): { code: string } {
  const compiled = compileTemplate({ source, filename, id });

  expect(compiled.errors).toEqual([]);

  return { code: compiled.code };
}
