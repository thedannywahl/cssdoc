import type { CssDocLanguageService } from "../service.ts";
import type { ClientSettings } from "../workspace.ts";

/** Configures hover presentation using a format supported by the client. */
export function configureHover(
  service: CssDocLanguageService,
  formats: readonly string[] | null | undefined,
  presentation: ClientSettings["hoverPresentation"],
): "markdown" | "plaintext" {
  const format =
    formats?.find(
      (candidate): candidate is "markdown" | "plaintext" =>
        candidate === "markdown" || candidate === "plaintext",
    ) ?? "plaintext";
  service.setHoverPresentation(format === "markdown" ? (presentation ?? "markdown") : "markdown");
  return format;
}
