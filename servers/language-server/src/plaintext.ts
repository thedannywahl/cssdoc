import { MarkdownExit, type Token } from "markdown-exit";

/** Markdown renderer used to convert hover content into plain text. */
const markdown = new MarkdownExit();

/** Flattens inline Markdown tokens and retains link destinations in parentheses. */
/** Flattens inline Markdown tokens and retains link destinations. */
function inlineText(tokens: readonly Token[]): string {
  let text = "";
  const links: Array<string | null> = [];
  for (const token of tokens) {
    text = appendInlineTextToken(text, links, token);
  }
  return text;
}

/** Appends one inline Markdown token to flattened hover text. */
function appendInlineTextToken(text: string, links: Array<string | null>, token: Token): string {
  if (token.type === "text" || token.type === "code_inline" || token.type === "html_inline") {
    return text + token.content;
  }
  if (token.type === "image") return appendInlineImage(text, token);
  if (token.type === "softbreak" || token.type === "hardbreak") return `${text}\n`;
  return appendInlineLinkToken(text, links, token);
}

/** Appends an inline image or alt text. */
function appendInlineImage(text: string, token: Token): string {
  return text + (token.children ? inlineText(token.children) : token.content);
}

/** Appends a link-open or link-close destination. */
function appendInlineLinkToken(text: string, links: Array<string | null>, token: Token): string {
  if (token.type === "link_open") {
    links.push(token.attrGet("href"));
  } else if (token.type === "link_close") {
    const href = links.pop();
    if (href) return `${text} (${href})`;
  }
  return text;
}

/** Render Markdown for LSP clients that support only plain text. */
export function hoverPlaintext(source: string): string {
  let result = "";
  for (const token of markdown.parse(source)) {
    switch (token.type) {
      case "inline":
        result += inlineText(token.children ?? []);
        break;
      case "list_item_open":
        result += "- ";
        break;
      case "list_item_close":
        result += "\n";
        break;
      case "paragraph_close":
        if (!token.hidden) result += "\n\n";
        break;
      case "heading_close":
      case "bullet_list_close":
      case "ordered_list_close":
        result += "\n";
        break;
      case "fence":
      case "code_block":
      case "html_block":
        result += `${token.content}\n`;
        break;
      case "hr":
        result += "\n";
        break;
      default:
        break;
    }
  }
  return result.trim();
}
