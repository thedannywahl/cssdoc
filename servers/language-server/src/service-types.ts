/** A 0-based LSP position. */
export interface LspPosition {
  /** Zero-based line number. */
  line: number;
  /** Zero-based UTF-16 code-unit offset within the line. */
  character: number;
}
/** A semantic token: position, length, token type, and modifiers. */
export interface LspSemanticToken {
  /** Zero-based line number. */
  line: number;
  /** Zero-based UTF-16 code-unit offset within the line. */
  startCharacter: number;
  /** Token length in UTF-16 code units. */
  length: number;
  /** Token type index in the server's legend. */
  tokenType: number;
  /** Bit set of modifier indexes in the server's legend. */
  tokenModifiers: number;
}
