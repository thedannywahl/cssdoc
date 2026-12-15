/**
 * `@cssdoc/language-server` — an editor-agnostic LSP server for the documented CSS surface: completion,
 * hover, definition, and deprecation quick-fixes over `@cssdoc/providers`. Editors that speak LSP (VS
 * Code, Neovim, JetBrains, Zed) spawn the `cssdoc-language-server` bin; importing the package gives you
 * the pure {@link CssDocLanguageService} to embed or `startLanguageServer()` to run it yourself.
 *
 * Construct CssDocLanguageService with an initial index, then update scopes after project changes.
 * Its methods use zero-based UTF-16 LSP coordinates. Pair openDocument and closeDocument to bound
 * source/index retention to live editor documents. startLanguageServer adds the stdio/IPC transport,
 * workspace discovery, configuration refresh, and client notifications around the same service.
 * The service returns data without taking ownership of the consuming editor's presentation.
 *
 * @module \@cssdoc/language-server
 */
export { CssDocLanguageService } from "./service.ts";
export type { EmbeddedOptionsProvider } from "./service/embedded-options.ts";
export type {
  LspCodeAction,
  LspCompletion,
  LspDiagnostic,
  LspHover,
  LspLocation,
  LspPosition,
  LspRange,
} from "./service.ts";
export { startLanguageServer } from "./server.ts";
