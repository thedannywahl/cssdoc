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
    void requestRefresh(
      connection,
      "semantic tokens",
      connection.languages.semanticTokens.refresh(),
    );
  }
  if (support.inlay) {
    void requestRefresh(connection, "inlay hints", connection.languages.inlayHint.refresh());
  }
}

/** Reports a rejected client refresh without blocking other refresh requests. */
async function requestRefresh(
  connection: Connection,
  feature: string,
  refresh: PromiseLike<void>,
): Promise<void> {
  try {
    await refresh;
  } catch (error) {
    connection.console.warn(`Cannot refresh ${feature}: ${String(error)}`);
  }
}
