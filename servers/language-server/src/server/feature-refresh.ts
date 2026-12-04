import type { ClientCapabilities, Connection } from "vscode-languageserver/node";

/** Client support for refreshing computed editor features. */
interface FeatureRefreshSupport {
  semantic: boolean;
  inlay: boolean;
}

/** Reads the client's workspace refresh capabilities. */
export function featureRefreshSupport(capabilities: ClientCapabilities): FeatureRefreshSupport {
  return {
    semantic: capabilities.workspace?.semanticTokens?.refreshSupport === true,
    inlay: capabilities.workspace?.inlayHint?.refreshSupport === true,
  };
}

/** Requests supported refreshes and reports client failures. */
export function refreshClientFeatures(
  connection: Connection,
  support: FeatureRefreshSupport,
): void {
  if (support.semantic) {
    void connection.languages.semanticTokens.refresh().catch((error: unknown) => {
      connection.console.warn(`Cannot refresh semantic tokens: ${String(error)}`);
    });
  }
  if (support.inlay) {
    void connection.languages.inlayHint.refresh().catch((error: unknown) => {
      connection.console.warn(`Cannot refresh inlay hints: ${String(error)}`);
    });
  }
}
