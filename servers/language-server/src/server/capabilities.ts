import { type InitializeResult, TextDocumentSyncKind } from "vscode-languageserver/node";

/** The features the server advertises in its `initialize` response. */
export const SERVER_CAPABILITIES: InitializeResult["capabilities"] = {
  textDocumentSync: {
    openClose: true,
    change: TextDocumentSyncKind.Incremental,
    save: { includeText: false },
  },
  completionProvider: { triggerCharacters: ["-", '"', "'", "(", " ", "@"] },
  hoverProvider: true,
  definitionProvider: true,
  codeActionProvider: true,
  semanticTokensProvider: {
    legend: {
      tokenTypes: ["keyword", "variable", "type", "comment", "decorator"],
      tokenModifiers: ["deprecated", "modification", "optional"],
    },
    full: true,
  },
  inlayHintProvider: true,
  workspace: { workspaceFolders: { supported: true, changeNotifications: true } },
};
