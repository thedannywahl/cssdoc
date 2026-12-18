/** A host language cssdoc can pull embedded CSS out of. */
export type EmbeddedHost = "js" | "html" | "markdown";

/** A stylesheet dialect identified in an embedded region. `sass` is parsed as SCSS syntax. */
export type CssDialect = "css" | "scss" | "sass" | "less";

/** An embedded CSS region in half-open UTF-16 host-source offsets. */
export interface EmbeddedCssRegion {
  /** Inclusive content start. */
  start: number;
  /** Exclusive content end. */
  end: number;
  /** The source language containing the region. */
  host: EmbeddedHost;
  /** The detected stylesheet dialect. */
  dialect: CssDialect;
}
