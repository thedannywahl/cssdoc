import { pathToFileURL } from "node:url";

import type { ExampleFilter } from "@cssdoc/core";
import type { TextDocument } from "vscode-languageserver-textdocument";
import {
  CompletionItemTag,
  type Connection,
  type InlayHintParams,
  type TextDocuments,
} from "vscode-languageserver/node";

import { hoverPlaintext } from "../plaintext.ts";
import type { CssDocLanguageService, LspDiagnostic } from "../service.ts";
import type { ClientSettings } from "../workspace.ts";
import { fsPathOf } from "./paths.ts";

/** Dependencies shared by the registered language-server handlers. */
interface FeatureContext {
  connection: Connection;
  documents: TextDocuments<TextDocument>;
  service: CssDocLanguageService;
  rootFor: (path: string) => string | undefined;
  optionsFor: (root?: string) => ClientSettings;
  hoverFilterFor: (uri: string, path: string | undefined) => ExampleFilter | null;
  hoverFormat: () => "markdown" | "plaintext";
}

/** Registers completion requests for open documents. */
function registerCompletion(context: FeatureContext): void {
  const { connection, documents, service } = context;
  connection.onCompletion((params) => {
    const doc = documents.get(params.textDocument.uri);
    if (!doc) return [];
    return service
      .completions(
        doc.getText(),
        params.position,
        fsPathOf(params.textDocument.uri),
        doc.languageId,
      )
      .map((c) => ({
        label: c.label,
        kind: c.kind,
        detail: c.detail,
        documentation: c.documentation,
        tags: c.deprecated ? [CompletionItemTag.Deprecated] : undefined,
        sortText: c.sortText,
        textEdit: c.textEdit,
      }));
  });
}

/** Registers hover requests with per-workspace display settings. */
function registerHover(context: FeatureContext): void {
  const { connection, documents, service, rootFor, optionsFor, hoverFilterFor, hoverFormat } =
    context;
  connection.onHover((params) => {
    const doc = documents.get(params.textDocument.uri);
    if (!doc) return null;
    const path = fsPathOf(doc.uri);
    const settings = optionsFor(path ? rootFor(path) : undefined);
    service.setHoverDetail(
      settings.hoverDetail ?? "full",
      settings.hoverSections ?? {},
      settings.hoverSectionOrder,
    );
    const hover = service.hover(
      doc.getText(),
      params.position,
      path,
      doc.languageId,
      hoverFilterFor(doc.uri, path),
    );
    return hover
      ? {
          contents: {
            kind: hoverFormat(),
            value: hoverFormat() === "plaintext" ? hoverPlaintext(hover.contents) : hover.contents,
          },
        }
      : null;
  });
}

/** Registers definition requests and converts paths to file URIs. */
function registerDefinition(context: FeatureContext): void {
  const { connection, documents, service } = context;
  connection.onDefinition((params) => {
    const doc = documents.get(params.textDocument.uri);
    if (!doc) return null;
    const location = service.definition(
      doc.getText(),
      params.position,
      fsPathOf(params.textDocument.uri),
      doc.languageId,
    );
    if (!location?.uri) return null;
    return { uri: pathToFileURL(location.uri).href, range: location.range };
  });
}

/** Registers quick fixes derived from diagnostic replacements. */
function registerCodeAction(context: FeatureContext): void {
  const { connection, service } = context;
  connection.onCodeAction((params) => {
    const diagnostics: LspDiagnostic[] = params.context.diagnostics.map((d) => {
      const data: unknown = d.data;
      let replace: string | undefined;
      if (typeof data === "object" && data !== null && "replace" in data) {
        if (data.replace !== undefined && typeof data.replace !== "string") {
          throw new TypeError("cssdoc diagnostic replacement must be a string");
        }
        replace = data.replace;
      }
      return {
        range: d.range,
        message: typeof d.message === "string" ? d.message : "",
        severity: 2,
        code: typeof d.code === "string" ? d.code : undefined,
        data: replace === undefined ? undefined : { replace },
      };
    });
    return service.codeActions(diagnostics, fsPathOf(params.textDocument.uri)).map((a) => ({
      title: a.title,
      kind: "quickfix" as const,
      edit: {
        changes: {
          [params.textDocument.uri]: [{ range: a.edit.range, newText: a.edit.newText }],
        },
      },
    }));
  });
}

/** Registers semantic tokens encoded as LSP deltas. */
function registerSemanticTokens(context: FeatureContext): void {
  const { connection, documents, service } = context;
  connection.onRequest(
    "textDocument/semanticTokens/full",
    (params: {
      textDocument: {
        uri: string;
      };
    }) => {
      const doc = documents.get(params.textDocument.uri);
      if (!doc) return { data: [] };
      const tokens = service.semanticTokens(doc.getText(), fsPathOf(doc.uri), doc.languageId);
      // Encode tokens in LSP format: build a delta array
      const data: number[] = [];
      let lastLine = 0;
      let lastStart = 0;
      for (const token of tokens.toSorted(
        (a, b) => a.line - b.line || a.startCharacter - b.startCharacter,
      )) {
        data.push(
          token.line - lastLine, // deltaLine
          token.line === lastLine ? token.startCharacter - lastStart : token.startCharacter, // deltaStart
          token.length, // length
          token.tokenType, // tokenType
          token.tokenModifiers,
        );
        lastLine = token.line;
        lastStart = token.startCharacter;
      }
      return { data };
    },
  );
}

/** Registers inlay hints for open documents. */
function registerInlayHints(context: FeatureContext): void {
  const { connection, documents, service } = context;
  connection.onRequest("textDocument/inlayHint", (params: InlayHintParams) => {
    const doc = documents.get(params.textDocument.uri);
    if (!doc) return [];
    return service
      .inlayHints(doc.getText(), fsPathOf(doc.uri), params.range, doc.languageId)
      .map((h) => ({
        position: h.position,
        label: h.label,
        kind: h.kind,
        tooltip: h.tooltip,
      }));
  });
}

/** Registers LSP feature handlers over the language service. */
export function registerFeatures(
  connection: Connection,
  documents: TextDocuments<TextDocument>,
  service: CssDocLanguageService,
  options: Omit<FeatureContext, "connection" | "documents" | "service">,
): void {
  const context = { connection, documents, service, ...options };
  registerCompletion(context);
  registerHover(context);
  registerDefinition(context);
  registerCodeAction(context);
  registerSemanticTokens(context);
  registerInlayHints(context);
}
