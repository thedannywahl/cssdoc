vim.lsp.config("cssdoc", {
  cmd = { "cssdoc-language-server", "--stdio" },
  root_markers = { { "cssdoc.json", "cssdoc.jsonc", "package.json", ".git" } },
  filetypes = {
    "css", "scss", "less", "html", "vue", "svelte", "astro", "markdown",
    "javascript", "javascriptreact", "typescript", "typescriptreact",
  },
})
vim.lsp.enable("cssdoc")
