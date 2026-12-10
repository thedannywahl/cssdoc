import { n as e } from "./rolldown-runtime-FLdVVtjm.js";
import { r as t, t as n } from "./arkregex-BnD2uzsr.js";
// node_modules/.pnpm/@cssdoc+regex@0.20.1/node_modules/@cssdoc/regex/dist/index.mjs
function r(e) {
	return e.regex ? e.regex : t.as(e.source, e.flags || "");
}
function i(e) {
	return t.as(c).test(e) ? `\\${e}` : e;
}
function a(e, t) {
	return i(e(t));
}
function o(e) {
	let t = e.BRACKET_OPEN_CHAR?.source || "[", n = e.BRACKET_CLOSE_CHAR?.source || "]";
	return (r, i) => {
		let a = e[r];
		if (!a) throw Error(`Pattern not found: ${r}`);
		if (a.source) return i && a.source.startsWith(t) && a.source.endsWith(n) ? a.source.slice(t.length, -n.length) : a.source;
		if (a.pattern) return a.pattern(o(e), i);
		throw Error(`No source or pattern for ${r}`);
	};
}
function s(e) {
	let t = o(e);
	for (let n of Object.values(e)) !n.source && n.pattern && (n.source = n.pattern(t, !1));
}
var c, l, u, d, f, p, m, h, g, _, v, y, b, x, S, C, w, T, E, D, O, k, A, j, M, N, P, F, I, L, R, z;
function B() {
	return (B = e((() => {
		n(), c = String.raw`[\\^$.|?*+()[\]{}]`, l = {
			REGEX_METACHARACTER: {
				name: "REGEX_METACHARACTER",
				tier: 0,
				source: c,
				description: "A character with special meaning in a regular expression",
				fixtures: {
					passes: [
						{ input: "." },
						{ input: "[" },
						{ input: "]" },
						{ input: "\\" }
					],
					fails: [{
						input: "-",
						reason: "ordinary character"
					}, {
						input: "a",
						reason: "ordinary character"
					}]
				}
			},
			ALPHA: {
				name: "ALPHA",
				grammarRule: "Letter",
				grammarSource: "cssdoc",
				grammarRelation: "exact",
				tier: 0,
				source: String.raw`[A-Za-z]`,
				description: "Alphabetic character (ASCII letters)",
				fixtures: {
					passes: [
						{ input: "a" },
						{ input: "Z" },
						{ input: "m" },
						{ input: "A" }
					],
					fails: [
						{
							input: "1",
							reason: "digit"
						},
						{
							input: "-",
							reason: "punctuation"
						},
						{
							input: " ",
							reason: "space"
						},
						{
							input: "",
							reason: "empty"
						}
					]
				}
			},
			ALPHA_LOWER: {
				name: "ALPHA_LOWER",
				tier: 0,
				source: String.raw`[a-z]`,
				description: "Lowercase alphabetic character",
				fixtures: {
					passes: [
						{ input: "a" },
						{ input: "z" },
						{ input: "m" }
					],
					fails: [
						{
							input: "A",
							reason: "uppercase"
						},
						{
							input: "Z",
							reason: "uppercase"
						},
						{
							input: "1",
							reason: "digit"
						},
						{
							input: "",
							reason: "empty"
						}
					]
				}
			},
			ALPHA_UPPER: {
				name: "ALPHA_UPPER",
				tier: 0,
				source: String.raw`[A-Z]`,
				description: "Uppercase alphabetic character",
				fixtures: {
					passes: [
						{ input: "A" },
						{ input: "Z" },
						{ input: "M" }
					],
					fails: [
						{
							input: "a",
							reason: "lowercase"
						},
						{
							input: "z",
							reason: "lowercase"
						},
						{
							input: "1",
							reason: "digit"
						},
						{
							input: "",
							reason: "empty"
						}
					]
				}
			},
			ALPHANUMERIC: {
				name: "ALPHANUMERIC",
				tier: 0,
				pattern: (e) => `[${e("DIGIT", !0)}${e("ALPHA", !0)}]`,
				description: "Alphanumeric character (letter or digit)",
				composedFrom: ["DIGIT", "ALPHA"],
				fixtures: {
					passes: [
						{ input: "0" },
						{ input: "a" },
						{ input: "Z" }
					],
					fails: [
						{
							input: "-",
							reason: "punctuation"
						},
						{
							input: " ",
							reason: "space"
						},
						{
							input: "",
							reason: "empty"
						}
					]
				}
			},
			ALPHANUMERIC_EXTENDED: {
				name: "ALPHANUMERIC_EXTENDED",
				tier: 0,
				pattern: (e) => `[${e("ALPHA", !0)}${e("DIGIT", !0)}\\-${e("UNDERSCORE_CHAR")}]`,
				description: "Alphanumeric with underscore and hyphen",
				composedFrom: [
					"ALPHA",
					"DIGIT",
					"UNDERSCORE_CHAR"
				],
				fixtures: {
					passes: [
						{ input: "a" },
						{ input: "0" },
						{ input: "_" },
						{ input: "-" }
					],
					fails: [
						{
							input: " ",
							reason: "space"
						},
						{
							input: "",
							reason: "empty"
						},
						{
							input: ".",
							reason: "period is not an identifier character"
						}
					]
				}
			},
			DIGIT: {
				name: "DIGIT",
				grammarRule: "Digit",
				grammarSource: "cssdoc",
				grammarRelation: "exact",
				tier: 0,
				source: String.raw`[0-9]`,
				description: "Single digit",
				fixtures: {
					passes: [
						{ input: "0" },
						{ input: "5" },
						{ input: "9" }
					],
					fails: [
						{
							input: "a",
							reason: "letter"
						},
						{
							input: "-",
							reason: "punctuation"
						},
						{
							input: " ",
							reason: "space"
						},
						{
							input: "",
							reason: "empty"
						}
					]
				}
			},
			DASH: {
				name: "DASH",
				tier: 0,
				source: String.raw`-`,
				description: "Hyphen-minus character",
				fixtures: {
					passes: [{ input: "-" }],
					fails: [
						{
							input: "—",
							reason: "em dash"
						},
						{
							input: "_",
							reason: "underscore"
						},
						{
							input: "",
							reason: "empty"
						}
					]
				}
			},
			DOUBLE_DASH: {
				name: "DOUBLE_DASH",
				tier: 0,
				source: String.raw`--`,
				description: "Double hyphen",
				fixtures: {
					passes: [{ input: "--" }],
					fails: [
						{
							input: "-",
							reason: "single dash"
						},
						{
							input: "",
							reason: "empty"
						},
						{
							input: "---",
							reason: "three dashes"
						}
					]
				}
			},
			UNDERSCORE_CHAR: {
				name: "UNDERSCORE_CHAR",
				tier: 0,
				source: "_",
				description: "Underscore character (literal)",
				fixtures: {
					passes: [{ input: "_" }],
					fails: [{
						input: "-",
						reason: "hyphen"
					}, {
						input: "a",
						reason: "letter, not the punctuation"
					}]
				}
			},
			HEX_DIGIT: {
				name: "HEX_DIGIT",
				tier: 0,
				source: String.raw`[0-9a-fA-F]`,
				description: "Hexadecimal digit",
				fixtures: {
					passes: [
						{ input: "0" },
						{ input: "f" },
						{ input: "F" }
					],
					fails: [
						{
							input: "g",
							reason: "not hex"
						},
						{
							input: "-",
							reason: "punctuation"
						},
						{
							input: "",
							reason: "empty"
						}
					]
				}
			},
			HEX_DIGIT_OR_WILDCARD: {
				name: "HEX_DIGIT_OR_WILDCARD",
				tier: 0,
				source: String.raw`[0-9a-fA-F?]`,
				description: "Hexadecimal digit or wildcard",
				fixtures: {
					passes: [
						{ input: "0" },
						{ input: "f" },
						{ input: "?" }
					],
					fails: [
						{
							input: "g",
							reason: "not hex"
						},
						{
							input: "*",
							reason: "not wildcard format"
						},
						{
							input: "",
							reason: "empty"
						}
					]
				}
			},
			SPACE_TAB: {
				name: "SPACE_TAB",
				tier: 0,
				source: String.raw`[ \t]`,
				description: "Space or tab whitespace",
				fixtures: {
					passes: [{ input: " " }, { input: "	" }],
					fails: [
						{
							input: "\n",
							reason: "newline"
						},
						{
							input: "",
							reason: "empty"
						},
						{
							input: "\r",
							reason: "carriage return"
						}
					]
				}
			},
			WORD_BOUNDARY: {
				name: "WORD_BOUNDARY",
				tier: 0,
				source: String.raw`\b`,
				description: "Zero-width word boundary",
				fixtures: {
					passes: [
						{
							input: "a ",
							note: "boundary after word char"
						},
						{ input: "a" },
						{ input: "_!" }
					],
					fails: [{
						input: "  ",
						reason: "no word characters"
					}, {
						input: "---",
						reason: "no word characters"
					}]
				}
			},
			CSS_IDENTIFIER_START: {
				name: "CSS_IDENTIFIER_START",
				tier: 0,
				source: String.raw`[a-zA-Z_\u0080-\uFFFF]`,
				description: "CSS identifier start",
				fixtures: {
					passes: [
						{ input: "a" },
						{ input: "_" },
						{ input: "é" }
					],
					fails: [
						{
							input: "0",
							reason: "digit"
						},
						{
							input: "-",
							reason: "hyphen not allowed at start"
						},
						{
							input: "",
							reason: "empty"
						}
					]
				}
			},
			CSS_IDENTIFIER_CONT: {
				name: "CSS_IDENTIFIER_CONT",
				tier: 0,
				source: String.raw`[\w\-\u0080-\uFFFF]`,
				description: "CSS identifier continuation",
				fixtures: {
					passes: [
						{ input: "a" },
						{ input: "0" },
						{ input: "_" },
						{ input: "-" },
						{ input: "é" }
					],
					fails: [
						{
							input: " ",
							reason: "space"
						},
						{
							input: "",
							reason: "empty"
						},
						{
							input: ".",
							reason: "period is not an identifier continuation"
						}
					]
				}
			},
			CSS_IDENTIFIER_CONT_NO_DASH: {
				name: "CSS_IDENTIFIER_CONT_NO_DASH",
				tier: 0,
				source: String.raw`[\w\u0080-\uFFFF]`,
				description: "CSS identifier continuation (no dash)",
				fixtures: {
					passes: [
						{ input: "a" },
						{ input: "0" },
						{ input: "_" },
						{ input: "é" }
					],
					fails: [
						{
							input: "-",
							reason: "dash not allowed"
						},
						{
							input: " ",
							reason: "space"
						},
						{
							input: "",
							reason: "empty"
						}
					]
				}
			},
			CSS_IDENTIFIER_START_WITH_DASH: {
				name: "CSS_IDENTIFIER_START_WITH_DASH",
				tier: 0,
				source: String.raw`[a-zA-Z_\-\u0080-\uFFFF]`,
				description: "CSS identifier start (with dash)",
				fixtures: {
					passes: [
						{ input: "a" },
						{ input: "_" },
						{ input: "-" },
						{ input: "é" }
					],
					fails: [
						{
							input: "0",
							reason: "digit"
						},
						{
							input: " ",
							reason: "space"
						},
						{
							input: "",
							reason: "empty"
						}
					]
				}
			},
			FORWARD_SLASH_CHAR: {
				name: "FORWARD_SLASH_CHAR",
				tier: 0,
				source: "/",
				description: "Forward slash character (literal)",
				fixtures: {
					passes: [{ input: "/" }],
					fails: [{
						input: "\\",
						reason: "backslash"
					}, {
						input: "a",
						reason: "letter, not the punctuation"
					}]
				}
			},
			BACKSLASH_CHAR: {
				name: "BACKSLASH_CHAR",
				tier: 0,
				source: "\\",
				description: "Backslash character (literal)",
				fixtures: {
					passes: [{ input: "\\" }],
					fails: [{
						input: "/",
						reason: "forward slash"
					}, {
						input: "a",
						reason: "letter, not the punctuation"
					}]
				}
			},
			DOC_COMMENT_START_TEXT: {
				name: "DOC_COMMENT_START_TEXT",
				tier: 0,
				pattern: (e) => `${e("FORWARD_SLASH_CHAR")}${e("ASTERISK_CHAR")}${e("ASTERISK_CHAR")}`,
				description: "CSS doc-comment opener as literal text",
				composedFrom: ["FORWARD_SLASH_CHAR", "ASTERISK_CHAR"],
				fixtures: {
					passes: [{ input: "/**" }],
					fails: [{
						input: "/*",
						reason: "ordinary comment"
					}, {
						input: "/***",
						reason: "extra asterisk"
					}]
				}
			},
			COMMENT_END_TEXT: {
				name: "COMMENT_END_TEXT",
				tier: 0,
				pattern: (e) => `${e("ASTERISK_CHAR")}${e("FORWARD_SLASH_CHAR")}`,
				description: "CSS block comment closer as literal text",
				composedFrom: ["ASTERISK_CHAR", "FORWARD_SLASH_CHAR"],
				fixtures: {
					passes: [{ input: "*/" }],
					fails: [{
						input: "/*",
						reason: "comment opener"
					}, {
						input: "**/",
						reason: "extra asterisk"
					}]
				}
			},
			FORWARD_SLASH: {
				name: "FORWARD_SLASH",
				tier: 0,
				source: String.raw`\/`,
				description: "Forward slash punctuation",
				fixtures: {
					passes: [{ input: "/" }],
					fails: [
						{
							input: "\\",
							reason: "backslash"
						},
						{
							input: "|",
							reason: "pipe"
						},
						{
							input: "",
							reason: "empty"
						}
					]
				}
			},
			ASTERISK: {
				name: "ASTERISK",
				tier: 0,
				pattern: (e) => `\\${e("ASTERISK_CHAR")}`,
				description: "Asterisk punctuation",
				composedFrom: ["ASTERISK_CHAR"],
				fixtures: {
					passes: [{ input: "*" }],
					fails: [
						{
							input: "+",
							reason: "plus"
						},
						{
							input: "×",
							reason: "multiplication sign"
						},
						{
							input: "",
							reason: "empty"
						}
					]
				}
			},
			ASTERISK_CHAR: {
				name: "ASTERISK_CHAR",
				tier: 0,
				source: "*",
				description: "Asterisk character (literal)",
				fixtures: {
					passes: [{ input: "*" }],
					fails: [{
						input: "+",
						reason: "plus"
					}, {
						input: "a",
						reason: "letter, not the punctuation"
					}]
				}
			},
			PLUS_CHAR: {
				name: "PLUS_CHAR",
				tier: 0,
				source: "+",
				description: "Plus character (literal)",
				fixtures: {
					passes: [{ input: "+" }],
					fails: [{
						input: "*",
						reason: "asterisk"
					}, {
						input: "a",
						reason: "letter, not the punctuation"
					}]
				}
			},
			CARET_CHAR: {
				name: "CARET_CHAR",
				tier: 0,
				source: "^",
				description: "Caret character (literal)",
				fixtures: {
					passes: [{ input: "^" }],
					fails: [{
						input: "$",
						reason: "dollar sign"
					}, {
						input: "a",
						reason: "letter, not the punctuation"
					}]
				}
			},
			DOLLAR_CHAR: {
				name: "DOLLAR_CHAR",
				tier: 0,
				source: "$",
				description: "Dollar sign character (literal)",
				fixtures: {
					passes: [{ input: "$" }],
					fails: [{
						input: "^",
						reason: "caret"
					}, {
						input: "a",
						reason: "letter, not the punctuation"
					}]
				}
			},
			TILDE_CHAR: {
				name: "TILDE_CHAR",
				tier: 0,
				source: "~",
				description: "Tilde character (literal)",
				fixtures: {
					passes: [{ input: "~" }],
					fails: [{
						input: "-",
						reason: "hyphen"
					}, {
						input: "a",
						reason: "letter, not the punctuation"
					}]
				}
			},
			AMPERSAND_CHAR: {
				name: "AMPERSAND_CHAR",
				tier: 0,
				source: "&",
				description: "Ampersand character (literal)",
				fixtures: {
					passes: [{ input: "&" }],
					fails: [{
						input: "+",
						reason: "plus"
					}, {
						input: "a",
						reason: "letter, not the punctuation"
					}]
				}
			},
			EQUALS_CHAR: {
				name: "EQUALS_CHAR",
				tier: 0,
				source: "=",
				description: "Equals sign character (literal)",
				fixtures: {
					passes: [{ input: "=" }],
					fails: [{
						input: "-",
						reason: "hyphen"
					}, {
						input: "a",
						reason: "letter, not the punctuation"
					}]
				}
			},
			LESS_THAN_CHAR: {
				name: "LESS_THAN_CHAR",
				tier: 0,
				source: "<",
				description: "Less-than character (literal)",
				fixtures: {
					passes: [{ input: "<" }],
					fails: [{
						input: ">",
						reason: "greater-than"
					}, {
						input: "a",
						reason: "letter, not the punctuation"
					}]
				}
			},
			GREATER_THAN_CHAR: {
				name: "GREATER_THAN_CHAR",
				tier: 0,
				source: ">",
				description: "Greater-than character (literal)",
				fixtures: {
					passes: [{ input: ">" }],
					fails: [{
						input: "<",
						reason: "less-than"
					}, {
						input: "a",
						reason: "letter, not the punctuation"
					}]
				}
			},
			COLON_CHAR: {
				name: "COLON_CHAR",
				tier: 0,
				source: ":",
				description: "Colon character (literal)",
				fixtures: {
					passes: [{ input: ":" }],
					fails: [{
						input: ";",
						reason: "semicolon"
					}, {
						input: "a",
						reason: "letter, not the punctuation"
					}]
				}
			},
			DOT_CHAR: {
				name: "DOT_CHAR",
				tier: 0,
				source: ".",
				description: "Period or dot character (literal)",
				fixtures: {
					passes: [{ input: "." }],
					fails: [{
						input: "…",
						reason: "ellipsis"
					}, {
						input: ",",
						reason: "comma"
					}]
				}
			},
			POUND_CHAR: {
				name: "POUND_CHAR",
				tier: 0,
				source: "#",
				description: "Hash or pound character (literal)",
				fixtures: {
					passes: [{ input: "#" }],
					fails: [{
						input: "@",
						reason: "at sign"
					}, {
						input: "№",
						reason: "numero sign"
					}]
				}
			},
			AT_CHAR: {
				name: "AT_CHAR",
				tier: 0,
				source: "@",
				description: "At sign character (literal)",
				fixtures: {
					passes: [{ input: "@" }],
					fails: [{
						input: "#",
						reason: "hash"
					}, {
						input: "a",
						reason: "letter, not the punctuation"
					}]
				}
			},
			PIPE_CHAR: {
				name: "PIPE_CHAR",
				tier: 0,
				source: "|",
				description: "Pipe character (literal)",
				fixtures: {
					passes: [{ input: "|" }],
					fails: [{
						input: "-",
						reason: "dash"
					}, {
						input: "a",
						reason: "letter, not the punctuation"
					}]
				}
			},
			PAREN_OPEN_CHAR: {
				name: "PAREN_OPEN_CHAR",
				tier: 0,
				source: "(",
				description: "Opening parenthesis character (literal)",
				fixtures: {
					passes: [{ input: "(" }],
					fails: [{
						input: ")",
						reason: "closing"
					}, {
						input: "a",
						reason: "letter, not the punctuation"
					}]
				}
			},
			PAREN_CLOSE_CHAR: {
				name: "PAREN_CLOSE_CHAR",
				tier: 0,
				source: ")",
				description: "Closing parenthesis character (literal)",
				fixtures: {
					passes: [{ input: ")" }],
					fails: [{
						input: "(",
						reason: "opening"
					}, {
						input: "a",
						reason: "letter, not the punctuation"
					}]
				}
			},
			BRACKET_OPEN_CHAR: {
				name: "BRACKET_OPEN_CHAR",
				tier: 0,
				source: "[",
				description: "Opening square bracket character (literal)",
				fixtures: {
					passes: [{ input: "[" }],
					fails: [{
						input: "]",
						reason: "closing"
					}, {
						input: "a",
						reason: "letter, not the punctuation"
					}]
				}
			},
			BRACKET_CLOSE_CHAR: {
				name: "BRACKET_CLOSE_CHAR",
				tier: 0,
				source: "]",
				description: "Closing square bracket character (literal)",
				fixtures: {
					passes: [{ input: "]" }],
					fails: [{
						input: "[",
						reason: "opening"
					}, {
						input: "a",
						reason: "letter, not the punctuation"
					}]
				}
			},
			QUOTE_SINGLE_CHAR: {
				name: "QUOTE_SINGLE_CHAR",
				tier: 0,
				source: "'",
				description: "Single quote character (literal)",
				fixtures: {
					passes: [{ input: "'" }],
					fails: [{
						input: "\"",
						reason: "double quote"
					}, {
						input: "a",
						reason: "letter, not the punctuation"
					}]
				}
			},
			QUOTE_DOUBLE_CHAR: {
				name: "QUOTE_DOUBLE_CHAR",
				tier: 0,
				source: "\"",
				description: "Double quote character (literal)",
				fixtures: {
					passes: [{ input: "\"" }],
					fails: [{
						input: "'",
						reason: "single quote"
					}, {
						input: "a",
						reason: "letter, not the punctuation"
					}]
				}
			},
			BACKTICK_CHAR: {
				name: "BACKTICK_CHAR",
				tier: 0,
				source: "`",
				description: "Backtick character (literal)",
				fixtures: {
					passes: [{ input: "`" }],
					fails: [{
						input: "'",
						reason: "single quote"
					}, {
						input: "a",
						reason: "letter, not the punctuation"
					}]
				}
			},
			BRACE_OPEN_CHAR: {
				name: "BRACE_OPEN_CHAR",
				tier: 0,
				source: "{",
				description: "Opening brace character (literal)",
				fixtures: {
					passes: [{ input: "{" }],
					fails: [{
						input: "}",
						reason: "closing"
					}, {
						input: "a",
						reason: "letter, not the punctuation"
					}]
				}
			},
			BRACE_CLOSE_CHAR: {
				name: "BRACE_CLOSE_CHAR",
				tier: 0,
				source: "}",
				description: "Closing brace character (literal)",
				fixtures: {
					passes: [{ input: "}" }],
					fails: [{
						input: "{",
						reason: "opening"
					}, {
						input: "a",
						reason: "letter, not the punctuation"
					}]
				}
			}
		}, u = (e, n = "none") => {
			let r = e.source;
			(n === "start" || n === "start-end") && (r = `^${r}`), (n === "end" || n === "start-end") && (r = `${r}$`);
			let i = e.flags.includes("g") ? e.flags : e.flags + "g";
			return t.as(r, i);
		}, d = {
			FILE_EXTENSION: {
				name: "FILE_EXTENSION",
				tier: 1,
				pattern: (e) => `${e("DOT")}(${e("ALPHA_LOWER")}+)$`,
				flags: "u",
				description: "Lowercase ASCII filename extension, capturing the extension without the dot",
				composedFrom: ["DOT", "ALPHA_LOWER"],
				fixtures: {
					passes: [
						{ input: ".scss" },
						{ input: ".js" },
						{ input: ".css" }
					],
					fails: [{
						input: ".CSS",
						reason: "uppercase"
					}, {
						input: ".css1",
						reason: "non-letter suffix"
					}]
				}
			},
			LESS_THAN: {
				name: "LESS_THAN",
				tier: 1,
				pattern: (e) => e("LESS_THAN_CHAR"),
				description: "Less-than character (regex pattern)",
				composedFrom: ["LESS_THAN_CHAR"],
				fixtures: {
					passes: [{ input: "<" }],
					fails: [{
						input: ">",
						reason: "greater-than"
					}, {
						input: "a",
						reason: "letter, not the punctuation"
					}]
				}
			},
			GREATER_THAN: {
				name: "GREATER_THAN",
				tier: 1,
				pattern: (e) => e("GREATER_THAN_CHAR"),
				description: "Greater-than character (regex pattern)",
				composedFrom: ["GREATER_THAN_CHAR"],
				fixtures: {
					passes: [{ input: ">" }],
					fails: [{
						input: "<",
						reason: "less-than"
					}, {
						input: "a",
						reason: "letter, not the punctuation"
					}]
				}
			},
			COMMENT_START: {
				name: "COMMENT_START",
				tier: 1,
				pattern: (e) => `${e("FORWARD_SLASH")}${e("ASTERISK")}`,
				description: "CSS block comment start (/*)",
				composedFrom: ["FORWARD_SLASH", "ASTERISK"],
				fixtures: {
					passes: [{ input: "/*" }],
					fails: [
						{
							input: "/",
							reason: "single slash"
						},
						{
							input: "*",
							reason: "single asterisk"
						},
						{
							input: "*/",
							reason: "comment end"
						},
						{
							input: "",
							reason: "empty"
						}
					]
				}
			},
			DOC_COMMENT_START: {
				name: "DOC_COMMENT_START",
				grammarRule: "CommentOpen",
				grammarSource: "cssdoc",
				grammarRelation: "exact",
				tier: 1,
				pattern: (e) => `${e("COMMENT_START")}${e("ASTERISK")}`,
				description: "CSS doc-comment opener (/**)",
				composedFrom: ["COMMENT_START", "ASTERISK"],
				fixtures: {
					passes: [{ input: "/**" }],
					fails: [{
						input: "/*",
						reason: "ordinary comment opener"
					}, {
						input: "**/",
						reason: "comment end"
					}]
				}
			},
			COMMENT_END: {
				name: "COMMENT_END",
				grammarRule: "CommentClose",
				grammarSource: "cssdoc",
				grammarRelation: "exact",
				tier: 1,
				pattern: (e) => `${e("ASTERISK")}${e("FORWARD_SLASH")}`,
				description: "CSS block comment end (*/)",
				composedFrom: ["ASTERISK", "FORWARD_SLASH"],
				fixtures: {
					passes: [{ input: "*/" }],
					fails: [
						{
							input: "/*",
							reason: "comment opener"
						},
						{
							input: "*",
							reason: "single asterisk"
						},
						{
							input: "/",
							reason: "single slash"
						}
					]
				}
			},
			COMMENT_LINE_MARKER: {
				name: "COMMENT_LINE_MARKER",
				tier: 1,
				source: String.raw`\*`,
				description: "CSS block comment line marker (*)",
				fixtures: {
					passes: [{ input: "*" }],
					fails: [
						{
							input: "/",
							reason: "slash"
						},
						{
							input: "**",
							reason: "double asterisk"
						},
						{
							input: "",
							reason: "empty"
						}
					]
				}
			},
			COMMENT_LINE_PREFIX: {
				name: "COMMENT_LINE_PREFIX",
				grammarRule: "LinePrefix",
				grammarSource: "cssdoc",
				grammarRelation: "related",
				tier: 1,
				pattern: (e) => String.raw`^\s*${e("COMMENT_LINE_MARKER")}\s?`,
				description: "Leading whitespace and a single block-comment line marker",
				composedFrom: ["COMMENT_LINE_MARKER"],
				fixtures: {
					passes: [
						{ input: "*" },
						{ input: "  * " },
						{ input: "	*	" }
					],
					fails: [{
						input: "  text",
						reason: "no comment line marker"
					}, {
						input: "**",
						reason: "two comment markers"
					}]
				}
			},
			WHITESPACE_RUN: {
				name: "WHITESPACE_RUN",
				tier: 1,
				source: String.raw`\s+`,
				flags: "u",
				description: "One or more JavaScript whitespace characters",
				fixtures: {
					passes: [
						{ input: " " },
						{ input: "	\n" },
						{ input: "\xA0" }
					],
					fails: [
						{
							input: "",
							reason: "requires at least one whitespace character"
						},
						{
							input: "x",
							reason: "letter"
						},
						{
							input: " 	x",
							reason: "contains a letter"
						}
					]
				}
			},
			AT: {
				name: "AT",
				grammarRule: "BlockSigil",
				grammarSource: "cssdoc",
				grammarRelation: "exact",
				tier: 1,
				pattern: (e) => e("AT_CHAR"),
				description: "At sign (regex pattern)",
				composedFrom: ["AT_CHAR"],
				fixtures: {
					passes: [{ input: "@" }],
					fails: [{
						input: "#",
						reason: "hash"
					}, {
						input: "a",
						reason: "letter, not the punctuation"
					}]
				}
			},
			PIPE: {
				name: "PIPE",
				tier: 1,
				pattern: (e) => a(e, "PIPE_CHAR"),
				description: "Pipe (regex pattern)",
				composedFrom: ["PIPE_CHAR"],
				fixtures: {
					passes: [{ input: "|" }],
					fails: [{
						input: "-",
						reason: "dash"
					}, {
						input: "a",
						reason: "letter, not the punctuation"
					}]
				}
			},
			PAREN_OPEN: {
				name: "PAREN_OPEN",
				tier: 1,
				pattern: (e) => a(e, "PAREN_OPEN_CHAR"),
				description: "Opening parenthesis (regex pattern)",
				composedFrom: ["PAREN_OPEN_CHAR"],
				fixtures: {
					passes: [{ input: "(" }],
					fails: [{
						input: ")",
						reason: "closing"
					}, {
						input: "a",
						reason: "letter, not the punctuation"
					}]
				}
			},
			PAREN_CLOSE: {
				name: "PAREN_CLOSE",
				tier: 1,
				pattern: (e) => a(e, "PAREN_CLOSE_CHAR"),
				description: "Closing parenthesis (regex pattern)",
				composedFrom: ["PAREN_CLOSE_CHAR"],
				fixtures: {
					passes: [{ input: ")" }],
					fails: [{
						input: "(",
						reason: "opening"
					}, {
						input: "a",
						reason: "letter, not the punctuation"
					}]
				}
			},
			COLON: {
				name: "COLON",
				tier: 1,
				pattern: (e) => e("COLON_CHAR"),
				description: "Colon (regex pattern)",
				composedFrom: ["COLON_CHAR"],
				fixtures: {
					passes: [{ input: ":" }],
					fails: [{
						input: ";",
						reason: "semicolon"
					}, {
						input: "a",
						reason: "letter, not the punctuation"
					}]
				}
			},
			DOT: {
				name: "DOT",
				tier: 1,
				pattern: (e) => a(e, "DOT_CHAR"),
				description: "Period or dot (regex pattern)",
				composedFrom: ["DOT_CHAR"],
				fixtures: {
					passes: [{ input: "." }],
					fails: [{
						input: "…",
						reason: "ellipsis"
					}, {
						input: ",",
						reason: "comma"
					}]
				}
			},
			POUND: {
				name: "POUND",
				tier: 1,
				pattern: (e) => e("POUND_CHAR"),
				description: "Hash or pound (regex pattern)",
				composedFrom: ["POUND_CHAR"],
				fixtures: {
					passes: [{ input: "#" }],
					fails: [{
						input: "@",
						reason: "at sign"
					}, {
						input: "№",
						reason: "numero sign"
					}]
				}
			},
			BRACKET_OPEN: {
				name: "BRACKET_OPEN",
				tier: 1,
				pattern: (e) => a(e, "BRACKET_OPEN_CHAR"),
				description: "Opening square bracket (regex pattern)",
				composedFrom: ["BRACKET_OPEN_CHAR"],
				fixtures: {
					passes: [{ input: "[" }],
					fails: [{
						input: "]",
						reason: "closing"
					}, {
						input: "a",
						reason: "letter, not the punctuation"
					}]
				}
			},
			BRACKET_CLOSE: {
				name: "BRACKET_CLOSE",
				tier: 1,
				pattern: (e) => a(e, "BRACKET_CLOSE_CHAR"),
				description: "Closing square bracket (regex pattern)",
				composedFrom: ["BRACKET_CLOSE_CHAR"],
				fixtures: {
					passes: [{ input: "]" }],
					fails: [{
						input: "[",
						reason: "opening"
					}, {
						input: "a",
						reason: "letter, not the punctuation"
					}]
				}
			},
			QUOTE_SINGLE: {
				name: "QUOTE_SINGLE",
				tier: 1,
				pattern: (e) => a(e, "QUOTE_SINGLE_CHAR"),
				description: "Single quote (regex pattern)",
				composedFrom: ["QUOTE_SINGLE_CHAR"],
				fixtures: {
					passes: [{ input: "'" }],
					fails: [{
						input: "\"",
						reason: "double quote"
					}, {
						input: "a",
						reason: "letter, not the punctuation"
					}]
				}
			},
			QUOTE_DOUBLE: {
				name: "QUOTE_DOUBLE",
				tier: 1,
				pattern: (e) => a(e, "QUOTE_DOUBLE_CHAR"),
				description: "Double quote (regex pattern)",
				composedFrom: ["QUOTE_DOUBLE_CHAR"],
				fixtures: {
					passes: [{ input: "\"" }],
					fails: [{
						input: "'",
						reason: "single quote"
					}, {
						input: "a",
						reason: "letter, not the punctuation"
					}]
				}
			},
			BRACE_OPEN: {
				name: "BRACE_OPEN",
				tier: 1,
				pattern: (e) => a(e, "BRACE_OPEN_CHAR"),
				description: "Opening brace (regex pattern)",
				composedFrom: ["BRACE_OPEN_CHAR"],
				fixtures: {
					passes: [{ input: "{" }],
					fails: [{
						input: "}",
						reason: "closing"
					}, {
						input: "a",
						reason: "letter, not the punctuation"
					}]
				}
			},
			BRACE_CLOSE: {
				name: "BRACE_CLOSE",
				tier: 1,
				pattern: (e) => a(e, "BRACE_CLOSE_CHAR"),
				description: "Closing brace (regex pattern)",
				composedFrom: ["BRACE_CLOSE_CHAR"],
				fixtures: {
					passes: [{ input: "}" }],
					fails: [{
						input: "{",
						reason: "opening"
					}, {
						input: "a",
						reason: "letter, not the punctuation"
					}]
				}
			}
		}, f = {
			CSS_IDENTIFIER: {
				name: "CSS_IDENTIFIER",
				grammarRule: "ident",
				grammarSource: "css",
				grammarRelation: "related",
				tier: 1,
				pattern: (e) => `(?<identifier>${e("CSS_IDENTIFIER_START")}${e("CSS_IDENTIFIER_CONT")}*)`,
				captures: { identifier: "Full CSS identifier" },
				description: "CSS identifier",
				composedFrom: ["CSS_IDENTIFIER_START", "CSS_IDENTIFIER_CONT"],
				fixtures: {
					passes: [
						{
							input: "my-class",
							note: "with dash"
						},
						{
							input: "_private",
							note: "with underscore"
						},
						{
							input: "🎨color",
							note: "with emoji"
						}
					],
					fails: [
						{
							input: "-my-class",
							reason: "cannot start with dash"
						},
						{
							input: "",
							reason: "empty"
						},
						{
							input: "2button",
							reason: "starts with a digit"
						}
					]
				}
			},
			CSS_NAME: {
				name: "CSS_NAME",
				grammarRule: "name",
				grammarSource: "css",
				grammarRelation: "related",
				tier: 1,
				pattern: (e) => `(?<name>${e("CSS_IDENTIFIER_START")}${e("CSS_IDENTIFIER_CONT_NO_DASH")}*)`,
				captures: { name: "CSS name without dashes" },
				description: "CSS name",
				composedFrom: ["CSS_IDENTIFIER_START", "CSS_IDENTIFIER_CONT_NO_DASH"],
				fixtures: {
					passes: [
						{
							input: "background",
							note: "simple"
						},
						{
							input: "color",
							note: "simple"
						},
						{ input: "_private" }
					],
					fails: [
						{
							input: "my-name",
							reason: "dashes not allowed"
						},
						{
							input: "-name",
							reason: "cannot start with dash"
						},
						{
							input: "",
							reason: "empty"
						}
					]
				}
			},
			CSS_NUMBER: {
				name: "CSS_NUMBER",
				grammarRule: "number",
				grammarSource: "css",
				grammarRelation: "related",
				tier: 1,
				pattern: (e) => {
					let t = e("DIGIT", !0);
					return `(?<number>(?<integer>[${t}]+)(?:\\.(?<decimal>[${t}]+))?)`;
				},
				captures: {
					number: "Full number",
					integer: "Integer part",
					decimal: "Decimal part (optional)"
				},
				description: "CSS number",
				composedFrom: ["DIGIT"],
				fixtures: {
					passes: [
						{
							input: "42",
							note: "integer"
						},
						{
							input: "3.14",
							note: "decimal"
						},
						{
							input: "0",
							note: "zero"
						}
					],
					fails: [
						{
							input: "a",
							reason: "not a number"
						},
						{
							input: "",
							reason: "empty"
						},
						{
							input: "1.",
							reason: "missing decimal digits"
						}
					]
				}
			},
			CSS_PERCENTAGE: {
				name: "CSS_PERCENTAGE",
				grammarRule: "percentage",
				grammarSource: "css",
				grammarRelation: "related",
				tier: 1,
				pattern: (e) => {
					let t = e("DIGIT", !0);
					return `(?<value>[${t}]+(?:\\.[${t}]+)?)%`;
				},
				captures: { value: "Numeric value without percent sign" },
				description: "CSS percentage",
				composedFrom: ["DIGIT"],
				fixtures: {
					passes: [
						{
							input: "50%",
							note: "integer"
						},
						{
							input: "100%",
							note: "three digits"
						},
						{
							input: "33.33%",
							note: "decimal"
						}
					],
					fails: [
						{
							input: "50",
							reason: "missing %"
						},
						{
							input: "",
							reason: "empty"
						},
						{
							input: "%50",
							reason: "percent sign precedes number"
						}
					]
				}
			},
			CSS_DIMENSION: {
				name: "CSS_DIMENSION",
				grammarRule: "dimension",
				grammarSource: "css",
				grammarRelation: "related",
				tier: 1,
				pattern: (e) => {
					let t = e("DIGIT", !0);
					return `(?<value>[${t}]+(?:\\.[${t}]+)?)(?<unit>${e("CSS_IDENTIFIER_START")}${e("CSS_IDENTIFIER_CONT")}*)`;
				},
				captures: {
					value: "Numeric value",
					unit: "Unit name (px, em, etc)"
				},
				description: "CSS dimension",
				composedFrom: [
					"DIGIT",
					"CSS_IDENTIFIER_START",
					"CSS_IDENTIFIER_CONT"
				],
				fixtures: {
					passes: [
						{
							input: "16px",
							note: "pixels"
						},
						{
							input: "2.5em",
							note: "decimal em"
						},
						{ input: "12rem" }
					],
					fails: [
						{
							input: "px16",
							reason: "unit after number"
						},
						{
							input: "100%",
							reason: "percent is not a standard dimension unit"
						},
						{
							input: "",
							reason: "empty"
						}
					]
				}
			},
			CSS_HASH_COLOR: {
				name: "CSS_HASH_COLOR",
				grammarRule: "hash",
				grammarSource: "css",
				grammarRelation: "related",
				tier: 1,
				pattern: (e) => {
					let t = e("HEX_DIGIT", !0);
					return `#(?<color>[${t}]{3}(?:[${t}]{3})?)`;
				},
				captures: { color: "Hex color without #" },
				description: "CSS hex color",
				composedFrom: ["HEX_DIGIT"],
				fixtures: {
					passes: [
						{
							input: "#fff",
							note: "3-digit"
						},
						{
							input: "#ffffff",
							note: "6-digit"
						},
						{
							input: "#000",
							note: "black"
						}
					],
					fails: [
						{
							input: "fff",
							reason: "missing #"
						},
						{
							input: "#ffff",
							reason: "4 digits not valid"
						},
						{
							input: "",
							reason: "empty"
						}
					]
				}
			},
			CSS_FUNCTION: {
				name: "CSS_FUNCTION",
				grammarRule: "function",
				grammarSource: "css",
				grammarRelation: "related",
				tier: 1,
				pattern: (e) => `(?<name>${e("CSS_IDENTIFIER_START_WITH_DASH")}${e("CSS_IDENTIFIER_CONT")}*)[${e("SPACE_TAB", !0)}]*\\(`,
				captures: { name: "Function name" },
				description: "CSS function call",
				composedFrom: [
					"CSS_IDENTIFIER_START_WITH_DASH",
					"CSS_IDENTIFIER_CONT",
					"SPACE_TAB"
				],
				fixtures: {
					passes: [
						{
							input: "rgb(",
							note: "basic"
						},
						{
							input: "var(",
							note: "custom property"
						},
						{
							input: "calc(",
							note: "calc function"
						}
					],
					fails: [
						{
							input: "rgb)",
							reason: "closing paren"
						},
						{
							input: "",
							reason: "empty"
						},
						{
							input: "1rgb(",
							reason: "name starts with a digit"
						}
					]
				}
			},
			CSS_KEYWORD: {
				name: "CSS_KEYWORD",
				grammarRule: "keyword",
				grammarSource: "css",
				grammarRelation: "related",
				tier: 1,
				source: String.raw`(?<keyword>auto|inherit|initial|revert|revert-layer|unset)`,
				captures: { keyword: "CSS keyword" },
				description: "CSS reserved keyword",
				fixtures: {
					passes: [
						{ input: "auto" },
						{ input: "inherit" },
						{ input: "initial" },
						{ input: "revert" },
						{ input: "revert-layer" },
						{ input: "unset" }
					],
					fails: [
						{
							input: "normal",
							reason: "not a reserved keyword"
						},
						{
							input: "",
							reason: "empty"
						},
						{
							input: "inheritance",
							reason: "keyword followed by additional characters"
						}
					]
				}
			},
			CSS_UNICODE_RANGE: {
				name: "CSS_UNICODE_RANGE",
				grammarRule: "unicode-range",
				grammarSource: "css",
				grammarRelation: "related",
				tier: 1,
				pattern: (e) => `u\\+(?<start>[${e("HEX_DIGIT_OR_WILDCARD", !0)}]{1,6})(?:-(?<range>[${e("HEX_DIGIT", !0)}]{1,6}))?`,
				captures: {
					start: "Start of range",
					range: "End of range (optional)"
				},
				description: "CSS Unicode range",
				composedFrom: ["HEX_DIGIT_OR_WILDCARD", "HEX_DIGIT"],
				fixtures: {
					passes: [
						{
							input: "u+26",
							note: "2 digits"
						},
						{
							input: "u+0-7F",
							note: "range"
						},
						{
							input: "u+0025-00FF",
							note: "4 digits to 4 digits"
						}
					],
					fails: [
						{
							input: "U+26",
							reason: "must be lowercase u"
						},
						{
							input: "26",
							reason: "missing u+"
						},
						{
							input: "",
							reason: "empty"
						}
					]
				}
			},
			CSS_PROPERTY_NAME: {
				name: "CSS_PROPERTY_NAME",
				grammarRule: "property-name",
				grammarSource: "css",
				grammarRelation: "related",
				tier: 1,
				pattern: (e) => `(?<name>(?<custom>${e("DOUBLE_DASH")})?${e("CSS_IDENTIFIER_START")}${e("CSS_IDENTIFIER_CONT")}*)`,
				captures: {
					name: "Full property name",
					custom: "Double dash if custom property"
				},
				description: "CSS property or custom property name",
				composedFrom: [
					"DOUBLE_DASH",
					"CSS_IDENTIFIER_START",
					"CSS_IDENTIFIER_CONT"
				],
				fixtures: {
					passes: [
						{
							input: "background-color",
							note: "standard property"
						},
						{
							input: "--my-var",
							note: "custom property"
						},
						{
							input: "color",
							note: "simple"
						}
					],
					fails: [
						{
							input: "-color",
							reason: "single dash not valid"
						},
						{
							input: "",
							reason: "empty"
						},
						{
							input: "--1color",
							reason: "custom name starts with a digit"
						}
					]
				}
			},
			PSEUDO_SELECTOR_FUNCTIONAL: {
				name: "PSEUDO_SELECTOR_FUNCTIONAL",
				tier: 1,
				pattern: (e) => `${e("COLON")}[${e("ALPHA", !0)}](?:${e("ALPHANUMERIC_EXTENDED")})*${e("PAREN_OPEN")}[^)]*${e("PAREN_CLOSE")}`,
				description: "Pseudo-selector with arguments like :is(), :has(), :not()",
				composedFrom: [
					"COLON",
					"ALPHA",
					"ALPHANUMERIC_EXTENDED",
					"PAREN_OPEN",
					"PAREN_CLOSE"
				],
				fixtures: {
					passes: [
						{ input: ":is(.foo)" },
						{ input: ":has(.bar)" },
						{ input: ":not(.baz)" },
						{ input: ":where(a, b)" }
					],
					fails: [
						{
							input: "is(.foo)",
							reason: "missing colon"
						},
						{
							input: ":active",
							reason: "no arguments"
						},
						{
							input: "",
							reason: "empty"
						}
					]
				}
			}
		}, p = {
			HTML_STANDARD_ELEMENT_NAME: {
				name: "HTML_STANDARD_ELEMENT_NAME",
				tier: 1,
				pattern: (e) => `${e("ALPHA_LOWER")}[${e("ALPHA_LOWER", !0)}${e("DIGIT", !0)}]*`,
				description: "Lowercase ASCII built-in-style element name shape, without validating membership",
				composedFrom: ["ALPHA_LOWER", "DIGIT"],
				fixtures: {
					passes: [
						{ input: "div" },
						{ input: "button" },
						{ input: "h1" }
					],
					fails: [
						{
							input: "my-element",
							reason: "custom-element-shaped name"
						},
						{
							input: "Button",
							reason: "uppercase"
						},
						{
							input: "-div",
							reason: "starts with hyphen"
						},
						{
							input: "",
							reason: "empty"
						}
					]
				}
			},
			HTML_LOWERCASE_TAG_NAME_LIKE: {
				name: "HTML_LOWERCASE_TAG_NAME_LIKE",
				tier: 1,
				pattern: (e) => `${e("ALPHA_LOWER")}[${e("ALPHA_LOWER", !0)}${e("DIGIT", !0)}${e("DASH")}]*`,
				flags: "u",
				description: "Lowercase ASCII tag-name heuristic with digits and hyphens, not a validator",
				composedFrom: [
					"ALPHA_LOWER",
					"DIGIT",
					"DASH"
				],
				fixtures: {
					passes: [
						{ input: "div" },
						{ input: "h1" },
						{ input: "x-" },
						{ input: "font-face" }
					],
					fails: [
						{
							input: "Button",
							reason: "uppercase"
						},
						{
							input: "x-a.b",
							reason: "dot isn't accepted"
						},
						{
							input: "1div",
							reason: "starts with a digit"
						}
					]
				}
			},
			HTML_CUSTOM_ELEMENT_LIKE_NAME: {
				name: "HTML_CUSTOM_ELEMENT_LIKE_NAME",
				tier: 1,
				pattern: (e) => {
					let t = e("ALPHA_LOWER"), n = `[${e("ALPHA_LOWER", !0)}${e("DIGIT", !0)}${e("DOT_CHAR")}${e("UNDERSCORE_CHAR")}${e("DASH")}]`;
					return `${t}${n}*${e("DASH")}${n}+`;
				},
				flags: "u",
				description: "ASCII custom-element-shaped name heuristic, not the complete HTML name grammar",
				composedFrom: [
					"ALPHA_LOWER",
					"DIGIT",
					"DOT_CHAR",
					"UNDERSCORE_CHAR",
					"DASH"
				],
				fixtures: {
					passes: [
						{ input: "x-button" },
						{ input: "a-b.c_1" },
						{ input: "x--" }
					],
					fails: [
						{
							input: "button",
							reason: "missing hyphen"
						},
						{
							input: "x-",
							reason: "missing suffix"
						},
						{
							input: "X-button",
							reason: "uppercase"
						},
						{
							input: "x-ñ",
							reason: "non-ASCII character"
						}
					]
				}
			},
			HTML_CUSTOM_ELEMENT_NAME: {
				name: "HTML_CUSTOM_ELEMENT_NAME",
				tier: 1,
				pattern: (e) => {
					let t = String.raw`[^${e("ALPHA_UPPER", !0)}\0\t\n\f\r ${e("FORWARD_SLASH_CHAR")}${e("GREATER_THAN_CHAR")}]`, n = String.raw`[^${e("ALPHA_UPPER", !0)}\0\t\n\f\r ${e("FORWARD_SLASH_CHAR")}${e("GREATER_THAN_CHAR")}${e("DASH")}]`;
					return `(?!(?:annotation-xml|color-profile|font-face|font-face-src|font-face-uri|font-face-format|font-face-name|missing-glyph)(?!${t}))${e("ALPHA_LOWER")}${n}*${e("DASH")}${t}*`;
				},
				flags: "u",
				description: "Valid custom element name under the HTML and DOM standards",
				composedFrom: [
					"ALPHA_LOWER",
					"ALPHA_UPPER",
					"DASH",
					"FORWARD_SLASH_CHAR",
					"GREATER_THAN_CHAR"
				],
				fixtures: {
					passes: [
						{ input: "my-element" },
						{ input: "x-" },
						{ input: "a-b.c_1" },
						{ input: "x-ñ" },
						{ input: "x-😀" },
						{ input: "x-<" },
						{ input: "font-face-extra" }
					],
					fails: [
						{
							input: "button",
							reason: "missing hyphen"
						},
						{
							input: "X-button",
							reason: "uppercase initial"
						},
						{
							input: "x-Button",
							reason: "uppercase character"
						},
						{
							input: "font-face",
							reason: "reserved name"
						},
						{
							input: "x-a/b",
							reason: "slash"
						},
						{
							input: "x-a>",
							reason: "greater-than sign"
						},
						{
							input: "x-\0",
							reason: "NUL"
						},
						{
							input: "x-a b",
							reason: "ASCII whitespace"
						}
					]
				}
			},
			HTML_ELEMENT_NAME: {
				name: "HTML_ELEMENT_NAME",
				tier: 1,
				pattern: (e) => `(?:${e("HTML_CUSTOM_ELEMENT_NAME")}|${e("HTML_STANDARD_ELEMENT_NAME")})`,
				flags: "u",
				description: "Built-in-style or custom-element-shaped name, without validating membership",
				composedFrom: ["HTML_CUSTOM_ELEMENT_NAME", "HTML_STANDARD_ELEMENT_NAME"],
				fixtures: {
					passes: [
						{ input: "div" },
						{ input: "h1" },
						{ input: "my-element" },
						{ input: "a-b.c_1" },
						{ input: "x-" },
						{ input: "x-ñ" }
					],
					fails: [
						{
							input: "Button",
							reason: "uppercase"
						},
						{
							input: "-div",
							reason: "starts with hyphen"
						},
						{
							input: "font-face",
							reason: "reserved custom element name"
						},
						{
							input: "",
							reason: "empty"
						}
					]
				}
			},
			HTML_LIKE_TAG_NAME: {
				name: "HTML_LIKE_TAG_NAME",
				tier: 1,
				pattern: (e) => String.raw`${e("ALPHA")}[\w${e("DASH")}]*`,
				flags: "u",
				description: "ASCII host-tag name heuristic with word characters and hyphens",
				composedFrom: ["ALPHA", "DASH"],
				fixtures: {
					passes: [
						{ input: "div" },
						{ input: "Button" },
						{ input: "x_1-item" }
					],
					fails: [
						{
							input: "my.component",
							reason: "dot isn't accepted"
						},
						{
							input: "1div",
							reason: "starts with a digit"
						},
						{
							input: "élément",
							reason: "non-ASCII initial"
						}
					]
				}
			},
			HTML_QUOTED_ATTRIBUTE_VALUE: {
				name: "HTML_QUOTED_ATTRIBUTE_VALUE",
				tier: 1,
				pattern: (e) => {
					let t = e("QUOTE_DOUBLE_CHAR"), n = e("QUOTE_SINGLE_CHAR");
					return `(?:${t}([^${t}]*)${t}|${n}([^${n}]*)${n})`;
				},
				flags: "u",
				description: "Double- or single-quoted attribute value, capturing the unquoted content",
				composedFrom: ["QUOTE_DOUBLE_CHAR", "QUOTE_SINGLE_CHAR"],
				fixtures: {
					passes: [
						{ input: "\"value\"" },
						{ input: "'value'" },
						{ input: "\"\"" },
						{ input: "\"a\nb\"" }
					],
					fails: [{
						input: "value",
						reason: "unquoted"
					}, {
						input: "\"value'",
						reason: "mismatched quotes"
					}]
				}
			},
			HTML_QUOTED_ATTRIBUTE: {
				name: "HTML_QUOTED_ATTRIBUTE",
				tier: 1,
				pattern: (e) => String.raw`([:\w${e("DASH")}]+)\s*${e("EQUALS_CHAR")}\s*${e("HTML_QUOTED_ATTRIBUTE_VALUE")}`,
				flags: "u",
				description: "ASCII-like attribute name and quoted value, capturing the name and either value",
				composedFrom: [
					"DASH",
					"EQUALS_CHAR",
					"HTML_QUOTED_ATTRIBUTE_VALUE"
				],
				fixtures: {
					passes: [
						{ input: "class=\"x\"" },
						{ input: "data-state = 'open'" },
						{ input: ":class=\"\"" }
					],
					fails: [{
						input: "disabled",
						reason: "no value"
					}, {
						input: "class=x",
						reason: "unquoted value"
					}]
				}
			},
			HTML_COMMENT: {
				name: "HTML_COMMENT",
				tier: 1,
				pattern: (e) => String.raw`${e("LESS_THAN_CHAR")}!${e("DOUBLE_DASH")}[\s\S]*?${e("DOUBLE_DASH")}${e("GREATER_THAN_CHAR")}`,
				flags: "u",
				description: "Non-greedy HTML comment delimiter heuristic, not a complete HTML comment parser",
				composedFrom: [
					"LESS_THAN_CHAR",
					"DOUBLE_DASH",
					"GREATER_THAN_CHAR"
				],
				fixtures: {
					passes: [
						{ input: "<!---->" },
						{ input: "<!-- text -->" },
						{ input: "<!-- a\nb -->" }
					],
					fails: [{
						input: "<!-- unfinished",
						reason: "no closing delimiter"
					}, {
						input: "/* text */",
						reason: "CSS comment"
					}]
				}
			},
			HTML_LIKE_STYLE_OPEN_TAG: {
				name: "HTML_LIKE_STYLE_OPEN_TAG",
				tier: 1,
				pattern: (e) => `${e("LESS_THAN_CHAR")}style([^${e("GREATER_THAN_CHAR")}]*)${e("GREATER_THAN_CHAR")}`,
				flags: "u",
				description: "Style opener prefix heuristic capturing text up to the first greater-than sign",
				composedFrom: ["LESS_THAN_CHAR", "GREATER_THAN_CHAR"],
				fixtures: {
					passes: [
						{ input: "<style>" },
						{ input: "<style lang=\"scss\">" },
						{ input: "<styles>" }
					],
					fails: [{
						input: "<style",
						reason: "missing greater-than sign"
					}, {
						input: "</style>",
						reason: "closing tag"
					}]
				}
			},
			HTML_LIKE_STYLE_CLOSE_PREFIX: {
				name: "HTML_LIKE_STYLE_CLOSE_PREFIX",
				tier: 1,
				pattern: (e) => `${e("LESS_THAN_CHAR")}${e("FORWARD_SLASH_CHAR")}style`,
				flags: "u",
				description: "Style closing-tag prefix heuristic, without requiring the closing greater-than sign",
				composedFrom: ["LESS_THAN_CHAR", "FORWARD_SLASH_CHAR"],
				fixtures: {
					passes: [{ input: "</style" }],
					fails: [{
						input: "<style",
						reason: "opening tag"
					}, {
						input: "<\/script",
						reason: "different tag"
					}]
				}
			}
		}, m = {
			JAVASCRIPT_TAGGED_TEMPLATE_BOUNDARY: {
				name: "JAVASCRIPT_TAGGED_TEMPLATE_BOUNDARY",
				tier: 1,
				pattern: (e) => String.raw`(?:[^${e("DOT_CHAR")}\w${e("DOLLAR_CHAR")}]|^)`,
				flags: "u",
				description: "Start of input or a character that can precede a bare template-tag identifier",
				composedFrom: ["DOT_CHAR", "DOLLAR_CHAR"],
				fixtures: {
					passes: [
						{ input: "" },
						{ input: " " },
						{ input: "=" }
					],
					fails: [
						{
							input: ".",
							reason: "member access"
						},
						{
							input: "$",
							reason: "identifier character"
						},
						{
							input: "a",
							reason: "identifier character"
						}
					]
				}
			},
			JAVASCRIPT_TAGGED_TEMPLATE_CHAIN_SEGMENT: {
				name: "JAVASCRIPT_TAGGED_TEMPLATE_CHAIN_SEGMENT",
				tier: 1,
				pattern: (e) => `(?:${e("DOT")}[${e("ALPHA", !0)}${e("DIGIT", !0)}${e("UNDERSCORE_CHAR")}${e("DOLLAR_CHAR")}]+|${e("PAREN_OPEN")}[^${e("PAREN_OPEN_CHAR")}${e("PAREN_CLOSE_CHAR")}]*${e("PAREN_CLOSE")})`,
				flags: "u",
				description: "A dotted member or non-nested call suffix in a template-tag expression heuristic",
				composedFrom: [
					"DOT",
					"ALPHA",
					"DIGIT",
					"UNDERSCORE_CHAR",
					"DOLLAR_CHAR",
					"PAREN_OPEN",
					"PAREN_OPEN_CHAR",
					"PAREN_CLOSE_CHAR",
					"PAREN_CLOSE"
				],
				fixtures: {
					passes: [
						{ input: ".button" },
						{ input: ".$_1" },
						{ input: "('div')" },
						{ input: "()" }
					],
					fails: [
						{
							input: ".",
							reason: "missing member name"
						},
						{
							input: "(fn())",
							reason: "nested parentheses"
						},
						{
							input: "[0]",
							reason: "computed member"
						}
					]
				}
			},
			JAVASCRIPT_QUOTED_OR_TEMPLATE_LITERAL_LIKE: {
				name: "JAVASCRIPT_QUOTED_OR_TEMPLATE_LITERAL_LIKE",
				tier: 1,
				pattern: (e) => String.raw`([${e("QUOTE_DOUBLE_CHAR")}${e("QUOTE_SINGLE_CHAR")}${e("BACKTICK_CHAR")}])((?:(?!\1)[\s\S])*)\1`,
				flags: "u",
				description: "Captured quoted or template literal heuristic without escape handling",
				composedFrom: [
					"QUOTE_DOUBLE_CHAR",
					"QUOTE_SINGLE_CHAR",
					"BACKTICK_CHAR"
				],
				fixtures: {
					passes: [
						{ input: "\"text\"" },
						{ input: "'text'" },
						{ input: "`text`" },
						{ input: "``" }
					],
					fails: [{
						input: "\"text",
						reason: "unclosed literal"
					}, {
						input: "text",
						reason: "unquoted text"
					}]
				}
			}
		}, h = {
			HTML_LIKE_DOTTED_TAG_NAME: {
				name: "HTML_LIKE_DOTTED_TAG_NAME",
				tier: 1,
				pattern: (e) => String.raw`${e("ALPHA")}[\w${e("DOT_CHAR")}${e("DASH")}]*`,
				flags: "u",
				description: "ASCII host-tag name heuristic that also accepts dots, as in JSX member names",
				composedFrom: [
					"ALPHA",
					"DOT_CHAR",
					"DASH"
				],
				fixtures: {
					passes: [
						{ input: "div" },
						{ input: "Button.Root" },
						{ input: "x_1-item" }
					],
					fails: [{
						input: "1div",
						reason: "starts with a digit"
					}, {
						input: "élément",
						reason: "non-ASCII initial"
					}]
				}
			},
			HTML_LIKE_CLASS_ATTRIBUTE_NAME: {
				name: "HTML_LIKE_CLASS_ATTRIBUTE_NAME",
				tier: 1,
				source: "(?:className|class)",
				flags: "u",
				description: "HTML class or JSX className attribute name",
				fixtures: {
					passes: [{ input: "class" }, { input: "className" }],
					fails: [{
						input: "classname",
						reason: "case differs"
					}, {
						input: "class:list",
						reason: "directive"
					}]
				}
			}
		}, g = {
			MARKDOWN_ATX_HEADING_PREFIX: {
				name: "MARKDOWN_ATX_HEADING_PREFIX",
				tier: 1,
				pattern: (e) => String.raw`${e("POUND_CHAR")}{1,6}\s`,
				description: "One to six heading markers followed by whitespace",
				composedFrom: ["POUND_CHAR"],
				fixtures: {
					passes: [
						{ input: "# " },
						{ input: "### " },
						{ input: "######	" }
					],
					fails: [
						{
							input: "#",
							reason: "missing whitespace"
						},
						{
							input: "#title",
							reason: "missing whitespace"
						},
						{
							input: "####### ",
							reason: "more than six markers"
						}
					]
				}
			},
			MARKDOWN_BACKTICK_FENCE: {
				name: "MARKDOWN_BACKTICK_FENCE",
				tier: 1,
				pattern: (e) => `${e("BACKTICK_CHAR")}{3}`,
				flags: "u",
				description: "Three backticks used as a Markdown fence marker, without line or block rules",
				composedFrom: ["BACKTICK_CHAR"],
				fixtures: {
					passes: [{ input: "```" }],
					fails: [{
						input: "``",
						reason: "fewer than three backticks"
					}, {
						input: "~~~",
						reason: "tilde fence"
					}]
				}
			},
			MARKDOWN_BACKTICK_FENCE_LINE_PREFIX: {
				name: "MARKDOWN_BACKTICK_FENCE_LINE_PREFIX",
				tier: 1,
				pattern: (e) => String.raw`(?:^|\n)\s*${e("MARKDOWN_BACKTICK_FENCE")}`,
				flags: "u",
				description: "Three backticks after the start of a line and optional whitespace",
				composedFrom: ["MARKDOWN_BACKTICK_FENCE"],
				fixtures: {
					passes: [
						{ input: "```" },
						{ input: "  ```" },
						{ input: "\n	```" }
					],
					fails: [{
						input: "text ```",
						reason: "not at the start of a line"
					}, {
						input: "~~~",
						reason: "tilde fence"
					}]
				}
			},
			MARKDOWN_SINGLE_BACKTICK_CODE_SPAN: {
				name: "MARKDOWN_SINGLE_BACKTICK_CODE_SPAN",
				tier: 1,
				pattern: (e) => {
					let t = e("BACKTICK_CHAR");
					return `(${t}[^${t}]*${t})`;
				},
				flags: "u",
				description: "Captured single-backtick-delimited span, including empty and multiline spans",
				composedFrom: ["BACKTICK_CHAR"],
				fixtures: {
					passes: [
						{ input: "`code`" },
						{ input: "``" },
						{ input: "`a\nb`" }
					],
					fails: [{
						input: "`unclosed",
						reason: "missing closing backtick"
					}, {
						input: "`a`b`",
						reason: "extra backtick"
					}]
				}
			},
			MARKDOWN_UNORDERED_LIST_MARKER: {
				name: "MARKDOWN_UNORDERED_LIST_MARKER",
				tier: 1,
				pattern: (e) => `[${e("DASH")}${e("ASTERISK_CHAR")}${e("PLUS_CHAR")}]`,
				flags: "u",
				description: "Unordered list marker character, without surrounding whitespace",
				composedFrom: [
					"DASH",
					"ASTERISK_CHAR",
					"PLUS_CHAR"
				],
				fixtures: {
					passes: [
						{ input: "-" },
						{ input: "*" },
						{ input: "+" }
					],
					fails: [{
						input: ">",
						reason: "blockquote marker"
					}, {
						input: "1.",
						reason: "ordered marker"
					}]
				}
			},
			MARKDOWN_ORDERED_LIST_MARKER: {
				name: "MARKDOWN_ORDERED_LIST_MARKER",
				tier: 1,
				pattern: (e) => `${e("DIGIT")}+${e("DOT")}`,
				flags: "u",
				description: "One or more ASCII digits followed by a period, without surrounding whitespace",
				composedFrom: ["DIGIT", "DOT"],
				fixtures: {
					passes: [
						{ input: "1." },
						{ input: "00." },
						{ input: "123." }
					],
					fails: [
						{
							input: "1)",
							reason: "parenthesis delimiter"
						},
						{
							input: ".",
							reason: "missing digits"
						},
						{
							input: "١.",
							reason: "non-ASCII digit"
						}
					]
				}
			}
		}, _ = {
			optional: "optional",
			opt: "optional",
			many: "many",
			"one-or-more": "one-or-more",
			more: "one-or-more"
		}, v = {
			CSSDOC_DIRECTIVE_KIND: {
				name: "CSSDOC_DIRECTIVE_KIND",
				tier: 2,
				source: String.raw`(?:disable-next-line|disable-line|disable|enable|expect-error)\b`,
				description: "Kind of an inline cssdoc diagnostic directive",
				fixtures: {
					passes: [
						{ input: "disable" },
						{ input: "disable-next-line" },
						{ input: "expect-error" }
					],
					fails: [{
						input: "disable-next",
						reason: "unsupported directive"
					}, {
						input: "enabled",
						reason: "not a directive"
					}]
				}
			},
			CSS_CLASS_REFERENCE: {
				name: "CSS_CLASS_REFERENCE",
				tier: 2,
				pattern: (e) => `${e("DOT")}(${e("ALPHANUMERIC_EXTENDED")}+)`,
				flags: "u",
				description: "Permissive class reference with its name captured",
				composedFrom: ["DOT", "ALPHANUMERIC_EXTENDED"],
				fixtures: {
					passes: [
						{ input: ".button" },
						{ input: ".-modifier" },
						{ input: ".1item" }
					],
					fails: [{
						input: "button",
						reason: "missing dot"
					}, {
						input: ".",
						reason: "missing name"
					}]
				}
			},
			CSSDOC_CUSTOM_STATE_SELECTOR: {
				name: "CSSDOC_CUSTOM_STATE_SELECTOR",
				grammarRule: "StateName",
				grammarSource: "cssdoc",
				grammarRelation: "related",
				tier: 2,
				pattern: (e) => String.raw`${e("COLON")}state${e("PAREN_OPEN")}\s*(${e("ALPHANUMERIC_EXTENDED")}+)\s*${e("PAREN_CLOSE")}`,
				flags: "u",
				description: "Custom state selector with its name captured",
				composedFrom: [
					"COLON",
					"PAREN_OPEN",
					"ALPHANUMERIC_EXTENDED",
					"PAREN_CLOSE"
				],
				fixtures: {
					passes: [
						{ input: ":state(open)" },
						{ input: ":state( -x )" },
						{ input: ":state(active)" }
					],
					fails: [{
						input: ":state()",
						reason: "missing state name"
					}, {
						input: ":state(open",
						reason: "missing closing parenthesis"
					}]
				}
			},
			CSSDOC_SHADOW_PART_SELECTOR: {
				name: "CSSDOC_SHADOW_PART_SELECTOR",
				tier: 2,
				pattern: (e) => String.raw`${e("COLON")}${e("COLON")}part${e("PAREN_OPEN")}\s*(${e("ALPHANUMERIC_EXTENDED")}+)\s*${e("PAREN_CLOSE")}`,
				flags: "u",
				description: "Shadow part selector with its name captured",
				composedFrom: [
					"COLON",
					"PAREN_OPEN",
					"ALPHANUMERIC_EXTENDED",
					"PAREN_CLOSE"
				],
				fixtures: {
					passes: [
						{ input: "::part(label)" },
						{ input: "::part( -x )" },
						{ input: "::part(content)" }
					],
					fails: [{
						input: ":part(label)",
						reason: "single colon"
					}, {
						input: "::part()",
						reason: "missing part name"
					}]
				}
			},
			CSSDOC_SCANNED_PSEUDO_SELECTOR: {
				name: "CSSDOC_SCANNED_PSEUDO_SELECTOR",
				tier: 2,
				pattern: (e) => `${e("COLON")}${e("COLON")}?${e("ALPHANUMERIC_EXTENDED")}+(${e("PAREN_OPEN")}[^${e("PAREN_CLOSE")}]*${e("PAREN_CLOSE")})?`,
				flags: "u",
				description: "Pseudo selector stripped before scanning classes",
				composedFrom: [
					"COLON",
					"ALPHANUMERIC_EXTENDED",
					"PAREN_OPEN",
					"PAREN_CLOSE"
				],
				fixtures: {
					passes: [
						{ input: ":hover" },
						{ input: "::part(label)" },
						{ input: ":not(.x)" }
					],
					fails: [{
						input: "hover",
						reason: "missing colon"
					}, {
						input: ":",
						reason: "missing pseudo name"
					}]
				}
			},
			CSSDOC_TYPED_STRUCTURE_REFERENCE: {
				name: "CSSDOC_TYPED_STRUCTURE_REFERENCE",
				grammarRule: "StructureReference",
				grammarSource: "cssdoc",
				grammarRelation: "fragment",
				tier: 2,
				pattern: (e) => String.raw`(${e("STRUCTURE_RECORD_KIND")})\s+(${e("CSSDOC_QUALIFIED_REFERENCE")})(?:${e("COLON")}(${e("ALPHANUMERIC_EXTENDED")}+))?(?:\s+(private))?`,
				flags: "u",
				description: "Typed structure reference body with kind, name, profile, and privacy captures",
				composedFrom: [
					"STRUCTURE_RECORD_KIND",
					"CSSDOC_QUALIFIED_REFERENCE",
					"COLON",
					"ALPHANUMERIC_EXTENDED"
				],
				fixtures: {
					passes: [
						{ input: "component menu.item:compact private" },
						{ input: "utility spacing" },
						{ input: "declaration tokens:compact" }
					],
					fails: [{
						input: "component",
						reason: "missing name"
					}, {
						input: "unknown menu",
						reason: "unknown kind"
					}]
				}
			},
			CSSDOC_SHORTHAND_STRUCTURE_REFERENCE: {
				name: "CSSDOC_SHORTHAND_STRUCTURE_REFERENCE",
				grammarRule: "StructureReference",
				grammarSource: "cssdoc",
				grammarRelation: "fragment",
				tier: 2,
				pattern: (e) => String.raw`(${e("CSSDOC_QUALIFIED_REFERENCE")})(?:${e("COLON")}(${e("ALPHANUMERIC_EXTENDED")}+))?(?:\s+(private))?`,
				flags: "u",
				description: "Shorthand structure reference body with name, profile, and privacy captures",
				composedFrom: [
					"CSSDOC_QUALIFIED_REFERENCE",
					"COLON",
					"ALPHANUMERIC_EXTENDED"
				],
				fixtures: {
					passes: [
						{ input: "menu.item:compact private" },
						{ input: "spacing" },
						{ input: "menu.item private" }
					],
					fails: [{
						input: ".menu",
						reason: "empty first segment"
					}, {
						input: "menu:",
						reason: "empty profile"
					}]
				}
			},
			CSSDOC_BASE_CLASS_NAME: {
				name: "CSSDOC_BASE_CLASS_NAME",
				grammarRule: "Identifier",
				grammarSource: "cssdoc",
				grammarRelation: "exact",
				tier: 2,
				pattern: (e) => `(?:${e("ALPHA")}|${e("UNDERSCORE_CHAR")})${e("ALPHANUMERIC_EXTENDED")}*`,
				description: "Class name accepted for base-class and scoped-part inference",
				composedFrom: [
					"ALPHA",
					"UNDERSCORE_CHAR",
					"ALPHANUMERIC_EXTENDED"
				],
				fixtures: {
					passes: [
						{ input: "button" },
						{ input: "PFX-badge" },
						{ input: "_part2" }
					],
					fails: [
						{
							input: "-modifier",
							reason: "starts with hyphen"
						},
						{
							input: "1part",
							reason: "starts with digit"
						},
						{
							input: "é",
							reason: "not ASCII"
						},
						{
							input: "",
							reason: "empty"
						}
					]
				}
			},
			CSSDOC_BASE_CLASS_REFERENCE: {
				name: "CSSDOC_BASE_CLASS_REFERENCE",
				tier: 2,
				pattern: (e) => `${e("DOT")}(${e("CSSDOC_BASE_CLASS_NAME")})`,
				flags: "u",
				description: "Class reference for base and scoped-part inference, capturing the name",
				composedFrom: ["DOT", "CSSDOC_BASE_CLASS_NAME"],
				fixtures: {
					passes: [
						{ input: ".button" },
						{ input: "._part2" },
						{ input: ".PFX-badge" }
					],
					fails: [{
						input: ".-modifier",
						reason: "starts with hyphen"
					}, {
						input: "button",
						reason: "missing dot"
					}]
				}
			},
			CSSDOC_ELEMENT_TAG: {
				name: "CSSDOC_ELEMENT_TAG",
				tier: 2,
				pattern: (e) => {
					let t = e("HTML_LOWERCASE_TAG_NAME_LIKE");
					return String.raw`${e("LESS_THAN")}?\s*(${t})\s*${e("GREATER_THAN")}?`;
				},
				flags: "u",
				description: "Element name in an element tag, with independently optional angle brackets",
				composedFrom: [
					"LESS_THAN",
					"HTML_LOWERCASE_TAG_NAME_LIKE",
					"GREATER_THAN"
				],
				fixtures: {
					passes: [
						{ input: "div" },
						{ input: "<div>" },
						{ input: "<div" },
						{ input: "div>" },
						{ input: "< my-element >" }
					],
					fails: [
						{
							input: "",
							reason: "missing name"
						},
						{
							input: "<1div>",
							reason: "name starts with a digit"
						},
						{
							input: "<div class=x>",
							reason: "attributes are not supported"
						},
						{
							input: "<DIV>",
							reason: "name must be lowercase"
						},
						{
							input: "<my-element.foo>",
							reason: "dot isn't accepted in cssdoc element tags"
						}
					]
				}
			},
			CSS_CLASS_ATTRIBUTE_SELECTOR: {
				name: "CSS_CLASS_ATTRIBUTE_SELECTOR",
				tier: 2,
				pattern: (e) => {
					let t = e("BRACKET_OPEN"), n = e("BRACKET_CLOSE"), r = e("QUOTE_SINGLE_CHAR"), i = e("QUOTE_DOUBLE_CHAR"), a = e("ASTERISK_CHAR"), o = e("CARET_CHAR"), s = e("DOLLAR_CHAR"), c = e("TILDE_CHAR"), l = e("PIPE_CHAR");
					return String.raw`${t}\s*class\s*([${c}${o}${s}${a}${l}]?)=\s*(?:${i}([^${i}]*)${i}|${r}([^${r}]*)${r}|([^${n}\s]*))\s*${n}`;
				},
				flags: "u",
				description: "Class attribute selector with operator and quoted or unquoted value captures",
				composedFrom: [
					"BRACKET_OPEN",
					"BRACKET_CLOSE",
					"QUOTE_SINGLE_CHAR",
					"QUOTE_DOUBLE_CHAR",
					"ASTERISK_CHAR",
					"CARET_CHAR",
					"DOLLAR_CHAR",
					"TILDE_CHAR",
					"PIPE_CHAR"
				],
				fixtures: {
					passes: [
						{ input: "[class*=\"-icon-\"]" },
						{ input: "[ class ~= 'active' ]" },
						{ input: "[class=active]" },
						{ input: "[class=]" }
					],
					fails: [
						{
							input: "[id=active]",
							reason: "not a class attribute"
						},
						{
							input: "[class!=active]",
							reason: "unsupported operator"
						},
						{
							input: "[class=active",
							reason: "missing closing bracket"
						}
					]
				}
			},
			CSSDOC_ATTRIBUTE_SELECTOR: {
				name: "CSSDOC_ATTRIBUTE_SELECTOR",
				grammarRule: "AttributeModifier",
				grammarSource: "cssdoc",
				grammarRelation: "related",
				tier: 2,
				pattern: (e) => {
					let t = e("BRACKET_OPEN"), n = e("BRACKET_CLOSE"), r = e("QUOTE_SINGLE_CHAR"), i = e("QUOTE_DOUBLE_CHAR");
					return String.raw`${t}(?:[^${n}${i}${r}]|${i}[^${i}]*${i}|${r}[^${r}]*${r})*${n}`;
				},
				description: "Bracketed CSS selector with quoted attribute values",
				composedFrom: [
					"BRACKET_OPEN",
					"BRACKET_CLOSE",
					"QUOTE_SINGLE_CHAR",
					"QUOTE_DOUBLE_CHAR"
				],
				fixtures: {
					passes: [
						{ input: "[disabled]" },
						{ input: "[data-value=\"a b\"]" },
						{ input: "[data-value='a]b']" }
					],
					fails: [
						{
							input: "",
							reason: "empty"
						},
						{
							input: "[disabled",
							reason: "missing closing bracket"
						},
						{
							input: "[data-value=\"unterminated]",
							reason: "unclosed quote"
						}
					]
				}
			},
			CSSDOC_SELECTOR_TOKEN: {
				name: "CSSDOC_SELECTOR_TOKEN",
				grammarRule: "CssSelectorArgument",
				grammarSource: "cssdoc",
				grammarRelation: "related",
				tier: 2,
				pattern: (e) => String.raw`(?:${e("CSSDOC_ATTRIBUTE_SELECTOR")}|[^\s${e("BRACKET_OPEN")}]+)+`,
				description: "Selector token with bracketed attributes that can contain whitespace",
				composedFrom: ["CSSDOC_ATTRIBUTE_SELECTOR", "BRACKET_OPEN"],
				fixtures: {
					passes: [
						{ input: ".button" },
						{ input: "[data-value=\"a b\"].button" },
						{ input: ":host" }
					],
					fails: [
						{
							input: "",
							reason: "empty"
						},
						{
							input: ".button .label",
							reason: "whitespace outside brackets"
						},
						{
							input: "[unfinished",
							reason: "unclosed bracket"
						}
					]
				}
			},
			CSSDOC_QUALIFIED_REFERENCE: {
				name: "CSSDOC_QUALIFIED_REFERENCE",
				grammarRule: "StructureReference",
				grammarSource: "cssdoc",
				grammarRelation: "fragment",
				tier: 2,
				pattern: (e) => {
					let t = `${e("ALPHANUMERIC_EXTENDED")}+`;
					return `${t}(?:${e("DOT")}${t})*`;
				},
				description: "Dot-separated reference segments accepted in structure tags",
				composedFrom: ["ALPHANUMERIC_EXTENDED", "DOT"],
				fixtures: {
					passes: [
						{ input: "menu.item" },
						{ input: "1._part" },
						{ input: "-item" }
					],
					fails: [
						{
							input: "",
							reason: "empty"
						},
						{
							input: ".item",
							reason: "empty first segment"
						},
						{
							input: "menu.",
							reason: "empty final segment"
						},
						{
							input: "menu..item",
							reason: "empty middle segment"
						}
					]
				}
			},
			CSSDOC_STRUCTURE_SLOT: {
				name: "CSSDOC_STRUCTURE_SLOT",
				grammarRule: "Selector",
				grammarSource: "cssdoc",
				grammarRelation: "related",
				tier: 2,
				pattern: (e) => {
					let t = e("BRACKET_OPEN"), n = e("BRACKET_CLOSE"), r = `[${e("QUOTE_DOUBLE_CHAR")}${e("QUOTE_SINGLE_CHAR")}]`, i = e("ALPHANUMERIC_EXTENDED");
					return String.raw`slot(?:${t}\s*name\s*=\s*${r}?(${i}+)${r}?\s*${n})?`;
				},
				description: "Default or named slot selector in a structure node",
				composedFrom: [
					"BRACKET_OPEN",
					"BRACKET_CLOSE",
					"QUOTE_DOUBLE_CHAR",
					"QUOTE_SINGLE_CHAR",
					"ALPHANUMERIC_EXTENDED"
				],
				fixtures: {
					passes: [
						{ input: "slot" },
						{ input: "slot[name=\"icon\"]" },
						{ input: "slot[ name = 'header_1' ]" },
						{ input: "slot[name=-item]" },
						{ input: "slot[name=\"icon']" }
					],
					fails: [
						{
							input: "",
							reason: "empty"
						},
						{
							input: "slot[name=]",
							reason: "empty name"
						},
						{
							input: "slot[name=icon].extra",
							reason: "additional selector"
						}
					]
				}
			},
			CSSDOC_CUSTOM_PROPERTY_TAG_NAME: {
				name: "CSSDOC_CUSTOM_PROPERTY_TAG_NAME",
				grammarRule: "CustomPropertyName",
				grammarSource: "cssdoc",
				grammarRelation: "exact",
				tier: 2,
				pattern: (e) => `${e("DOUBLE_DASH")}${e("ALPHANUMERIC_EXTENDED")}+`,
				description: "Custom property name accepted in a cssdoc tag",
				composedFrom: ["DOUBLE_DASH", "ALPHANUMERIC_EXTENDED"],
				fixtures: {
					passes: [
						{ input: "--color" },
						{ input: "--123" },
						{ input: "--_value" },
						{ input: "---" }
					],
					fails: [
						{
							input: "--",
							reason: "missing name"
						},
						{
							input: "color",
							reason: "missing prefix"
						},
						{
							input: "--a.b",
							reason: "dot in name"
						}
					]
				}
			},
			CSSDOC_BLOCK_TAG_NAME: {
				name: "CSSDOC_BLOCK_TAG_NAME",
				grammarRule: "CustomTag",
				grammarSource: "cssdoc",
				grammarRelation: "related",
				tier: 2,
				pattern: (e) => String.raw`${e("ALPHA")}[\w${e("DASH")}]*`,
				description: "Block tag name without its at sign",
				composedFrom: ["ALPHA", "DASH"],
				fixtures: {
					passes: [
						{ input: "summary" },
						{ input: "custom_tag2" },
						{ input: "a--b" }
					],
					fails: [
						{
							input: "",
							reason: "empty"
						},
						{
							input: "2tag",
							reason: "starts with a digit"
						},
						{
							input: "@summary",
							reason: "includes an at sign"
						}
					]
				}
			},
			CSSDOC_EXAMPLE_LABEL: {
				name: "CSSDOC_EXAMPLE_LABEL",
				grammarRule: "ExampleLabels",
				grammarSource: "cssdoc",
				grammarRelation: "fragment",
				tier: 2,
				pattern: (e) => {
					let t = `[${e("ALPHA_LOWER", !0)}${e("DIGIT", !0)}]`;
					return `${t}+(?:${e("DASH")}${t}+)*`;
				},
				description: "Lowercase alphanumeric example label with optional hyphens",
				composedFrom: [
					"ALPHA_LOWER",
					"DIGIT",
					"DASH"
				],
				fixtures: {
					passes: [
						{ input: "docs" },
						{ input: "interactive-demo" },
						{ input: "v2" }
					],
					fails: [
						{
							input: "",
							reason: "empty"
						},
						{
							input: "Docs",
							reason: "uppercase"
						},
						{
							input: "-docs",
							reason: "leading hyphen"
						},
						{
							input: "docs--demo",
							reason: "consecutive hyphens"
						},
						{
							input: "docs-",
							reason: "trailing hyphen"
						}
					]
				}
			},
			CSSDOC_DESCRIPTION_SEPARATOR: {
				name: "CSSDOC_DESCRIPTION_SEPARATOR",
				grammarRule: "Separator",
				grammarSource: "cssdoc",
				grammarRelation: "exact",
				tier: 2,
				pattern: (e) => `(?:—|${e("DASH")}{1,2})`,
				description: "Separator between a cssdoc tag argument and its description",
				composedFrom: ["DASH"],
				fixtures: {
					passes: [
						{ input: "—" },
						{ input: "-" },
						{ input: "--" }
					],
					fails: [
						{
							input: "---",
							reason: "more than two hyphens"
						},
						{
							input: "–",
							reason: "en dash"
						},
						{
							input: "",
							reason: "empty"
						}
					]
				}
			},
			CSSDOC_MODIFIER_ANNOTATION_PREFIX: {
				name: "CSSDOC_MODIFIER_ANNOTATION_PREFIX",
				grammarRule: "ModifierBody",
				grammarSource: "cssdoc",
				grammarRelation: "fragment",
				tier: 2,
				pattern: (e) => String.raw`(?:[${e("DASH")}—]\s*)?`,
				description: "Optional punctuation before a modifier annotation",
				composedFrom: ["DASH"],
				fixtures: {
					passes: [
						{ input: "" },
						{ input: "-" },
						{ input: "— " },
						{ input: "-	" }
					],
					fails: [{
						input: "--",
						reason: "only one punctuation character is allowed"
					}, {
						input: " ",
						reason: "whitespace requires a punctuation character"
					}]
				}
			},
			CSSDOC_MODIFIER_REFERENCE: {
				name: "CSSDOC_MODIFIER_REFERENCE",
				grammarRule: "CssReference",
				grammarSource: "cssdoc",
				grammarRelation: "related",
				tier: 2,
				pattern: (e) => String.raw`(?:${e("DOT")}?[\w-]+|${e("BRACKET_OPEN")}[^${e("BRACKET_CLOSE")}]*${e("BRACKET_CLOSE")})`,
				description: "A bare, class, or bracketed canonical modifier reference",
				composedFrom: [
					"DOT",
					"BRACKET_OPEN",
					"BRACKET_CLOSE"
				],
				fixtures: {
					passes: [
						{ input: "-active" },
						{ input: ".active" },
						{ input: "[aria-selected=true]" },
						{ input: "[]" }
					],
					fails: [
						{
							input: "",
							reason: "empty"
						},
						{
							input: ".",
							reason: "missing name"
						},
						{
							input: "[active",
							reason: "unclosed bracket"
						}
					]
				}
			},
			RECORD_REFERENCE_NAME: {
				name: "RECORD_REFERENCE_NAME",
				tier: 2,
				pattern: (e) => `[${e("ALPHA", !0)}](?:${e("ALPHANUMERIC_EXTENDED")})*`,
				description: "Record reference name (starts with letter, then alphanumeric with hyphens)",
				composedFrom: ["ALPHA", "ALPHANUMERIC_EXTENDED"],
				fixtures: {
					passes: [
						{ input: "button" },
						{ input: "my-component" },
						{ input: "Alert" }
					],
					fails: [
						{
							input: "-button",
							reason: "starts with hyphen"
						},
						{
							input: "1button",
							reason: "starts with digit"
						},
						{
							input: "",
							reason: "empty"
						}
					]
				}
			},
			CSSDOC_TAG_NAME: {
				name: "CSSDOC_TAG_NAME",
				tier: 2,
				pattern: (e) => {
					let t = e("ALPHA", !0);
					return `@(?<tag>[${t}][${t}]*(?:-[${t}]+)*)`;
				},
				captures: { tag: "Tag name without @" },
				description: "CssDoc tag name",
				composedFrom: ["ALPHA"],
				fixtures: {
					passes: [
						{ input: "@component" },
						{ input: "@name" },
						{ input: "@css-property" }
					],
					fails: [
						{
							input: "component",
							reason: "missing @"
						},
						{
							input: "@123",
							reason: "starts with digit"
						},
						{
							input: "",
							reason: "empty"
						}
					]
				}
			},
			CSSDOC_SELECTOR: {
				name: "CSSDOC_SELECTOR",
				grammarRule: "Selector",
				grammarSource: "cssdoc",
				grammarRelation: "related",
				tier: 2,
				pattern: (e) => `(?<selector>(?:${e("CSS_IDENTIFIER_START_WITH_DASH")}${e("CSS_IDENTIFIER_CONT")}*|[.#\\[\\]:~+>\\s])+)`,
				captures: { selector: "CSS selector" },
				description: "CSS selector",
				composedFrom: ["CSS_IDENTIFIER_START_WITH_DASH", "CSS_IDENTIFIER_CONT"],
				fixtures: {
					passes: [
						{
							input: ".my-class",
							note: "class selector"
						},
						{
							input: "#my-id",
							note: "id selector"
						},
						{
							input: ".class > .nested",
							note: "child combinator"
						}
					],
					fails: [
						{
							input: "",
							reason: "empty"
						},
						{
							input: "@",
							reason: "at sign is outside this selector pattern"
						},
						{
							input: "!",
							reason: "exclamation mark is outside this selector pattern"
						}
					]
				}
			},
			CSSDOC_MODIFIER_NAME: {
				name: "CSSDOC_MODIFIER_NAME",
				grammarRule: "ModifierName",
				grammarSource: "cssdoc",
				grammarRelation: "related",
				tier: 2,
				pattern: (e) => `(?<name>${e("CSS_IDENTIFIER_START")}${e("CSS_IDENTIFIER_CONT")}*)`,
				captures: { name: "Modifier name" },
				description: "Modifier name",
				composedFrom: ["CSS_IDENTIFIER_START", "CSS_IDENTIFIER_CONT"],
				fixtures: {
					passes: [
						{ input: "hover" },
						{ input: "my-modifier" },
						{ input: "active" }
					],
					fails: [
						{
							input: "-dash",
							reason: "starts with dash"
						},
						{
							input: "123",
							reason: "starts with digit"
						},
						{
							input: "",
							reason: "empty"
						}
					]
				}
			},
			CSSDOC_MODIFIER_ATTRIBUTE: {
				name: "CSSDOC_MODIFIER_ATTRIBUTE",
				grammarRule: "AttributeModifier",
				grammarSource: "cssdoc",
				grammarRelation: "related",
				tier: 2,
				pattern: (e) => `\\[(?<attr>[${e("ALPHA", !0)}]+)\\s*=\\s*(?<value>[^\\]]+)\\]`,
				captures: {
					attr: "Attribute name",
					value: "Attribute value"
				},
				description: "Modifier with attribute selector",
				composedFrom: ["ALPHA"],
				fixtures: {
					passes: [
						{ input: "[type=button]" },
						{
							input: "[role = tab]",
							note: "with spaces"
						},
						{ input: "[disabled=true]" }
					],
					fails: [
						{
							input: "[type]",
							reason: "missing value"
						},
						{
							input: "",
							reason: "empty"
						},
						{
							input: "[type=button",
							reason: "missing closing bracket"
						}
					]
				}
			},
			CSSDOC_PSEUDO_SELECTOR: {
				name: "CSSDOC_PSEUDO_SELECTOR",
				tier: 2,
				source: String.raw`(?<pseudo>::?(?:before|after|first-letter|first-line|placeholder|selection|backdrop))`,
				captures: { pseudo: "Pseudo element" },
				description: "Pseudo selector",
				fixtures: {
					passes: [
						{ input: "::before" },
						{ input: "::after" },
						{
							input: ":before",
							note: "single colon also valid"
						}
					],
					fails: [
						{
							input: "before",
							reason: "missing colon"
						},
						{
							input: "",
							reason: "empty"
						},
						{
							input: "::",
							reason: "missing pseudo name"
						}
					]
				}
			},
			CSSDOC_CARDINALITY: {
				name: "CSSDOC_CARDINALITY",
				grammarRule: "StructureBody",
				grammarSource: "cssdoc",
				grammarRelation: "fragment",
				tier: 2,
				pattern: (e) => {
					let t = Object.keys(_).join("|"), n = Object.entries(_).filter(([, e]) => e === "one-or-more").map(([e]) => e).join("|"), r = e("DIGIT"), i = e("COLON"), a = e("DASH");
					return String.raw`(?<card>(?:(?<oomKw>${n})${i}max${a}(?<oomMax>${r}+)|max${a}(?<max>${r}+)|(?<kw>${t})))`;
				},
				captures: {
					card: "Cardinality modifier",
					oomKw: "One-or-more keyword",
					oomMax: "One-or-more upper bound",
					max: "Upper bound",
					kw: "Cardinality keyword"
				},
				composedFrom: [
					"DIGIT",
					"COLON",
					"DASH"
				],
				description: "Cardinality suffix in structure, without the leading colon",
				fixtures: {
					passes: [
						{ input: "optional" },
						{ input: "opt" },
						{ input: "many" },
						{ input: "one-or-more" },
						{ input: "more" },
						{ input: "max-5" },
						{ input: "one-or-more:max-3" },
						{ input: "more:max-4" }
					],
					fails: [
						{
							input: "",
							reason: "missing cardinality"
						},
						{
							input: "zero-or-more",
							reason: "unsupported keyword"
						},
						{
							input: "exactly-one",
							reason: "unsupported keyword"
						},
						{
							input: "optional:max-2",
							reason: "optional cannot have a bound"
						},
						{
							input: "max-",
							reason: "missing bound"
						}
					]
				}
			},
			CSSDOC_STRUCTURE_TAG_KEYWORD: {
				name: "CSSDOC_STRUCTURE_TAG_KEYWORD",
				tier: 2,
				pattern: (e) => `${e("AT")}structure${e("WORD_BOUNDARY")}`,
				description: "The @structure tag keyword",
				composedFrom: ["AT", "WORD_BOUNDARY"],
				fixtures: {
					passes: [{ input: "@structure" }],
					fails: [{
						input: "@structure_foo",
						reason: "not a word boundary"
					}, {
						input: "structure",
						reason: "no @"
					}]
				}
			},
			CSSDOC_ANY_TAG_KEYWORD: {
				name: "CSSDOC_ANY_TAG_KEYWORD",
				tier: 2,
				pattern: (e) => `${e("AT")}${e("ALPHA")}+${e("WORD_BOUNDARY")}`,
				description: "Any @-prefixed tag keyword",
				composedFrom: [
					"AT",
					"ALPHA",
					"WORD_BOUNDARY"
				],
				fixtures: {
					passes: [
						{ input: "@structure" },
						{ input: "@component" },
						{ input: "@part" }
					],
					fails: [{
						input: "@123",
						reason: "not alphabetic"
					}, {
						input: "structure",
						reason: "no @"
					}]
				}
			},
			TAG_NAME_PLACEHOLDER: {
				name: "TAG_NAME_PLACEHOLDER",
				tier: 2,
				pattern: (e) => `${e("AT")}${e("ALPHA")}+`,
				description: "Tag name placeholder for text replacement (@tagname)",
				composedFrom: ["AT", "ALPHA"],
				fixtures: {
					passes: [
						{ input: "@structure" },
						{ input: "@component" },
						{ input: "@ref" }
					],
					fails: [{
						input: "@123",
						reason: "not alphabetic"
					}, {
						input: "structure",
						reason: "no @"
					}]
				}
			},
			STRUCTURE_RECORD_KIND: {
				name: "STRUCTURE_RECORD_KIND",
				tier: 2,
				source: String.raw`(?:component|name|utility|declaration)`,
				description: "Structure record kind (component, name, utility, or declaration)",
				fixtures: {
					passes: [
						{ input: "component" },
						{ input: "name" },
						{ input: "utility" },
						{ input: "declaration" }
					],
					fails: [
						{
							input: "rule",
							reason: "not a valid record kind"
						},
						{
							input: "unknown",
							reason: "not a valid record kind"
						},
						{
							input: "button",
							reason: "not a record kind"
						}
					]
				}
			}
		}, y = {
			CSSDOC_COMPONENT_REF: {
				name: "CSSDOC_COMPONENT_REF",
				grammarRule: "StructureBody",
				grammarSource: "cssdoc",
				grammarRelation: "related",
				tier: 3,
				pattern: (e) => `(?<ref>${e("CSS_IDENTIFIER")}(?::${e("CSSDOC_CARDINALITY")})?)`,
				captures: { ref: "Component reference" },
				description: "Component reference with optional cardinality",
				composedFrom: ["CSS_IDENTIFIER", "CSSDOC_CARDINALITY"],
				fixtures: {
					passes: [
						{
							input: "button",
							note: "simple component"
						},
						{
							input: "button:optional",
							note: "with cardinality"
						},
						{
							input: "button:opt",
							note: "shorthand cardinality"
						},
						{
							input: "button:many",
							note: "many cardinality"
						},
						{
							input: "button:max-5",
							note: "with max"
						},
						{
							input: "button:more:max-4",
							note: "bounded shorthand"
						}
					],
					fails: [
						{
							input: "",
							reason: "empty"
						},
						{
							input: "button:",
							reason: "missing cardinality"
						},
						{
							input: "button:zero-or-more",
							reason: "unsupported cardinality"
						}
					]
				}
			},
			CSSDOC_PART_NAME: {
				name: "CSSDOC_PART_NAME",
				grammarRule: "PartName",
				grammarSource: "cssdoc",
				grammarRelation: "related",
				tier: 3,
				pattern: (e) => `(?<name>${e("CSS_IDENTIFIER_START")}${e("CSS_IDENTIFIER_CONT")}*)`,
				captures: { name: "Part name" },
				description: "Part name",
				composedFrom: ["CSS_IDENTIFIER_START", "CSS_IDENTIFIER_CONT"],
				fixtures: {
					passes: [
						{ input: "button" },
						{ input: "my-part" },
						{ input: "icon2" }
					],
					fails: [
						{
							input: "-part",
							reason: "starts with dash"
						},
						{
							input: "",
							reason: "empty"
						},
						{
							input: "2part",
							reason: "starts with a digit"
						}
					]
				}
			},
			CSSDOC_CSSPROP_NAME: {
				name: "CSSDOC_CSSPROP_NAME",
				grammarRule: "CustomPropertyName",
				grammarSource: "cssdoc",
				grammarRelation: "related",
				tier: 3,
				pattern: (e) => `(?<name>(?<custom>${e("DOUBLE_DASH")})?${e("CSS_IDENTIFIER_START")}${e("CSS_IDENTIFIER_CONT")}*)`,
				captures: {
					name: "Full property name",
					custom: "Double dash if custom"
				},
				description: "Property or custom property name",
				composedFrom: [
					"DOUBLE_DASH",
					"CSS_IDENTIFIER_START",
					"CSS_IDENTIFIER_CONT"
				],
				fixtures: {
					passes: [
						{ input: "background-color" },
						{ input: "--my-color" },
						{ input: "color" }
					],
					fails: [
						{
							input: "-color",
							reason: "single dash not valid"
						},
						{
							input: "",
							reason: "empty"
						},
						{
							input: "--1color",
							reason: "custom name starts with a digit"
						}
					]
				}
			},
			CSSDOC_CSSSTATE_NAME: {
				name: "CSSDOC_CSSSTATE_NAME",
				grammarRule: "StateName",
				grammarSource: "cssdoc",
				grammarRelation: "related",
				tier: 3,
				pattern: (e) => `(?<name>${e("CSS_IDENTIFIER_START")}${e("CSS_IDENTIFIER_CONT")}*)`,
				captures: { name: "State name" },
				description: "State name",
				composedFrom: ["CSS_IDENTIFIER_START", "CSS_IDENTIFIER_CONT"],
				fixtures: {
					passes: [
						{ input: "active" },
						{ input: "my-state" },
						{ input: "open2" }
					],
					fails: [
						{
							input: "-state",
							reason: "starts with dash"
						},
						{
							input: "",
							reason: "empty"
						},
						{
							input: "2state",
							reason: "starts with a digit"
						}
					]
				}
			},
			CSSDOC_VARIANT_NAME: {
				name: "CSSDOC_VARIANT_NAME",
				grammarRule: "StructureBody",
				grammarSource: "cssdoc",
				grammarRelation: "related",
				tier: 3,
				pattern: (e) => `(?<name>${e("CSS_IDENTIFIER_START")}${e("CSS_IDENTIFIER_CONT")}*)`,
				captures: { name: "Variant name" },
				description: "Variant name",
				composedFrom: ["CSS_IDENTIFIER_START", "CSS_IDENTIFIER_CONT"],
				fixtures: {
					passes: [
						{ input: "default" },
						{ input: "button-group" },
						{ input: "compact2" }
					],
					fails: [
						{
							input: "-variant",
							reason: "starts with dash"
						},
						{
							input: "",
							reason: "empty"
						},
						{
							input: "2variant",
							reason: "starts with a digit"
						}
					]
				}
			},
			CSSDOC_SLOT_NAME: {
				name: "CSSDOC_SLOT_NAME",
				grammarRule: "SlotName",
				grammarSource: "cssdoc",
				grammarRelation: "related",
				tier: 3,
				pattern: (e) => {
					let t = e("ALPHA", !0);
					return `(?<name>[${t}][${t}0-9]*(?:-[${t}0-9]+)*)`;
				},
				captures: { name: "Slot name" },
				description: "Slot name",
				composedFrom: ["ALPHA"],
				fixtures: {
					passes: [
						{ input: "content" },
						{ input: "my-slot" },
						{ input: "slot1" }
					],
					fails: [
						{
							input: "-slot",
							reason: "starts with dash"
						},
						{
							input: "1slot",
							reason: "starts with digit"
						},
						{
							input: "",
							reason: "empty"
						}
					]
				}
			},
			CSSDOC_EXAMPLE_LANG: {
				name: "CSSDOC_EXAMPLE_LANG",
				tier: 3,
				source: String.raw`(?<lang>css|html|javascript|js|typescript|ts|jsx|tsx|json|markdown|md|text|plain)`,
				captures: { lang: "Language identifier" },
				description: "@example language identifier",
				fixtures: {
					passes: [
						{ input: "css" },
						{ input: "html" },
						{ input: "javascript" }
					],
					fails: [
						{
							input: "python",
							reason: "not a web language"
						},
						{
							input: "",
							reason: "empty"
						},
						{
							input: "CSS",
							reason: "language identifiers are lowercase"
						}
					]
				}
			},
			TOKEN_WHITESPACE: {
				name: "TOKEN_WHITESPACE",
				tier: 3,
				source: String.raw`[ \t]*`,
				description: "Horizontal whitespace (space or tab)",
				fixtures: {
					passes: [
						{ input: " " },
						{ input: "	" },
						{ input: "" }
					],
					fails: [{
						input: "\n",
						reason: "newline"
					}, {
						input: "x",
						reason: "not whitespace"
					}]
				}
			},
			TOKEN_IDENTIFIER: {
				name: "TOKEN_IDENTIFIER",
				tier: 3,
				pattern: (e) => `[${e("ALPHA", !0)}](?:${e("ALPHANUMERIC_EXTENDED")})*`,
				description: "Base identifier (letter, then alphanumeric with dash/underscore)",
				composedFrom: ["ALPHA", "ALPHANUMERIC_EXTENDED"],
				fixtures: {
					passes: [
						{ input: "name" },
						{ input: "my_name" },
						{ input: "my-name" }
					],
					fails: [{
						input: "-name",
						reason: "starts with dash"
					}, {
						input: "1name",
						reason: "starts with a digit"
					}]
				}
			},
			TOKEN_QUALIFIED_IDENTIFIER: {
				name: "TOKEN_QUALIFIED_IDENTIFIER",
				tier: 3,
				pattern: (e) => {
					let t = e("ALPHA", !0), n = e("ALPHANUMERIC_EXTENDED");
					return `[${t}](?:${n})*(?:${e("DOT")}[${t}](?:${n})*)*`;
				},
				description: "Qualified identifier (dot-separated)",
				composedFrom: [
					"ALPHA",
					"ALPHANUMERIC_EXTENDED",
					"DOT"
				],
				fixtures: {
					passes: [
						{ input: "name" },
						{ input: "menu.item" },
						{ input: "menu.item.icon" }
					],
					fails: [{
						input: "menu.",
						reason: "trailing dot"
					}, {
						input: "menu..item",
						reason: "empty segment"
					}]
				}
			},
			TOKEN_QUALIFIED_IDENTIFIER_OPTIONAL: {
				name: "TOKEN_QUALIFIED_IDENTIFIER_OPTIONAL",
				tier: 3,
				pattern: (e) => {
					let t = e("ALPHA", !0), n = e("ALPHANUMERIC_EXTENDED", !0);
					return `(?:[${t}][${n}]*(?:${e("DOT")}[${t}][${n}]*)*)?`;
				},
				description: "Optional qualified identifier",
				composedFrom: [
					"ALPHA",
					"ALPHANUMERIC_EXTENDED",
					"DOT"
				],
				fixtures: {
					passes: [
						{ input: "name" },
						{ input: "" },
						{ input: "menu.item" }
					],
					fails: [{
						input: "menu.",
						reason: "trailing dot"
					}, {
						input: ".menu",
						reason: "empty first segment"
					}]
				}
			},
			TOKEN_MODIFIER_NAME: {
				name: "TOKEN_MODIFIER_NAME",
				tier: 3,
				pattern: (e) => `-?[${e("ALPHA", !0)}](?:${e("ALPHANUMERIC_EXTENDED")})*`,
				description: "Modifier name (optional leading dash)",
				composedFrom: ["ALPHA", "ALPHANUMERIC_EXTENDED"],
				fixtures: {
					passes: [
						{ input: "name" },
						{ input: "-name" },
						{ input: "-color-primary" }
					],
					fails: [
						{
							input: "",
							reason: "empty"
						},
						{
							input: "--name",
							reason: "two leading dashes"
						},
						{
							input: "1name",
							reason: "starts with a digit"
						}
					]
				}
			},
			TOKEN_MODIFIER_NAME_OPTIONAL: {
				name: "TOKEN_MODIFIER_NAME_OPTIONAL",
				tier: 3,
				pattern: (e) => `(?:-?[${e("ALPHA", !0)}](?:${e("ALPHANUMERIC_EXTENDED")})*)?`,
				description: "Optional modifier name",
				composedFrom: ["ALPHA", "ALPHANUMERIC_EXTENDED"],
				fixtures: {
					passes: [
						{ input: "name" },
						{ input: "" },
						{ input: "-dark" }
					],
					fails: [{
						input: "--dark",
						reason: "two leading dashes"
					}, {
						input: "1name",
						reason: "starts with a digit"
					}]
				}
			},
			TOKEN_CLASS_SELECTOR: {
				name: "TOKEN_CLASS_SELECTOR",
				tier: 3,
				pattern: (e) => `${e("DOT")}?[${e("ALPHA", !0)}](?:${e("ALPHANUMERIC_EXTENDED")})*`,
				description: "Class selector (optional leading dot)",
				composedFrom: [
					"DOT",
					"ALPHA",
					"ALPHANUMERIC_EXTENDED"
				],
				fixtures: {
					passes: [
						{ input: "name" },
						{ input: ".name" },
						{ input: ".button-primary" }
					],
					fails: [
						{
							input: "",
							reason: "empty"
						},
						{
							input: ".1button",
							reason: "name starts with a digit"
						},
						{
							input: "..button",
							reason: "two leading dots"
						}
					]
				}
			},
			TOKEN_CLASS_SELECTOR_REQUIRED_DOT: {
				name: "TOKEN_CLASS_SELECTOR_REQUIRED_DOT",
				tier: 3,
				pattern: (e) => `${e("DOT")}[${e("ALPHA", !0)}](?:${e("ALPHANUMERIC_EXTENDED")})*`,
				description: "Class selector with required leading dot",
				composedFrom: [
					"DOT",
					"ALPHA",
					"ALPHANUMERIC_EXTENDED"
				],
				fixtures: {
					passes: [
						{ input: ".name" },
						{ input: ".button" },
						{ input: ".menu-item" }
					],
					fails: [{
						input: "name",
						reason: "missing dot"
					}, {
						input: ".123",
						reason: "starts with digit"
					}]
				}
			},
			TOKEN_CLASS_SELECTOR_OPTIONAL: {
				name: "TOKEN_CLASS_SELECTOR_OPTIONAL",
				tier: 3,
				pattern: (e) => `(?:${e("DOT")}?[${e("ALPHA", !0)}](?:${e("ALPHANUMERIC_EXTENDED")})*)?`,
				description: "Optional class selector",
				composedFrom: [
					"DOT",
					"ALPHA",
					"ALPHANUMERIC_EXTENDED"
				],
				fixtures: {
					passes: [
						{ input: "name" },
						{ input: "" },
						{ input: ".button" }
					],
					fails: [{
						input: ".1button",
						reason: "name starts with a digit"
					}, {
						input: "..button",
						reason: "two leading dots"
					}]
				}
			},
			TOKEN_CUSTOM_PROPERTY: {
				name: "TOKEN_CUSTOM_PROPERTY",
				tier: 3,
				pattern: (e) => `${e("DOUBLE_DASH")}[${e("ALPHA", !0)}](?:${e("ALPHANUMERIC_EXTENDED")})*`,
				description: "Custom CSS property (--name)",
				composedFrom: [
					"DOUBLE_DASH",
					"ALPHA",
					"ALPHANUMERIC_EXTENDED"
				],
				fixtures: {
					passes: [
						{ input: "--color" },
						{ input: "--button-color" },
						{ input: "--size" }
					],
					fails: [{
						input: "color",
						reason: "no dash"
					}, {
						input: "--1color",
						reason: "name starts with a digit"
					}]
				}
			},
			TOKEN_CUSTOM_PROPERTY_OPTIONAL: {
				name: "TOKEN_CUSTOM_PROPERTY_OPTIONAL",
				tier: 3,
				pattern: (e) => `(?:${e("DOUBLE_DASH")}[${e("ALPHA", !0)}](?:${e("ALPHANUMERIC_EXTENDED")})*)?`,
				description: "Optional custom CSS property",
				composedFrom: [
					"DOUBLE_DASH",
					"ALPHA",
					"ALPHANUMERIC_EXTENDED"
				],
				fixtures: {
					passes: [
						{ input: "--color" },
						{ input: "" },
						{ input: "--button-color" }
					],
					fails: [{
						input: "color",
						reason: "missing double dash"
					}, {
						input: "--1color",
						reason: "name starts with a digit"
					}]
				}
			},
			TOKEN_REF_NUMBER: {
				name: "TOKEN_REF_NUMBER",
				tier: 3,
				pattern: (e) => {
					let t = e("DIGIT");
					return `(?:${t})+(?:${e("DOT")}(?:${t})*)?`;
				},
				description: "Numeric reference (digits with optional dot and more digits)",
				composedFrom: ["DIGIT", "DOT"],
				fixtures: {
					passes: [
						{ input: "1" },
						{ input: "42" },
						{ input: "1.2" },
						{ input: "2." }
					],
					fails: [
						{
							input: "",
							reason: "empty"
						},
						{
							input: ".",
							reason: "just a dot"
						},
						{
							input: "1.a",
							reason: "non-numeric suffix"
						}
					]
				}
			},
			TOKEN_REF_NUMBER_OPTIONAL: {
				name: "TOKEN_REF_NUMBER_OPTIONAL",
				tier: 3,
				pattern: (e) => `(?:(?:${e("DIGIT")})+${e("DOT")}?)?`,
				description: "Optional numeric reference",
				composedFrom: ["DIGIT", "DOT"],
				fixtures: {
					passes: [
						{ input: "1" },
						{ input: "" },
						{ input: "42." }
					],
					fails: [{
						input: ".",
						reason: "missing digits"
					}, {
						input: "1.2",
						reason: "additional digits after dot"
					}]
				}
			},
			TOKEN_PSEUDO_CLASS: {
				name: "TOKEN_PSEUDO_CLASS",
				tier: 3,
				pattern: (e) => {
					let t = e("COLON"), n = e("ALPHA", !0), r = e("ALPHANUMERIC_EXTENDED");
					return `${t}?[${n}](?:${r})*(?:${e("PAREN_OPEN")}(?:${r})*${e("PAREN_CLOSE")})?`;
				},
				description: "Pseudo-class or state (optional colon, optional parens)",
				composedFrom: [
					"COLON",
					"ALPHA",
					"ALPHANUMERIC_EXTENDED",
					"PAREN_OPEN",
					"PAREN_CLOSE"
				],
				fixtures: {
					passes: [
						{ input: "active" },
						{ input: ":active" },
						{ input: "state(open)" }
					],
					fails: [
						{
							input: "",
							reason: "empty"
						},
						{
							input: ":",
							reason: "missing name"
						},
						{
							input: ":state(open",
							reason: "missing closing parenthesis"
						}
					]
				}
			},
			TOKEN_PSEUDO_CLASS_OPTIONAL: {
				name: "TOKEN_PSEUDO_CLASS_OPTIONAL",
				tier: 3,
				pattern: (e) => {
					let t = e("COLON"), n = e("ALPHA", !0), r = e("ALPHANUMERIC_EXTENDED");
					return `(?:${t}?[${n}](?:${r})*(?:${e("PAREN_OPEN")}(?:${r})*${e("PAREN_CLOSE")})?)?`;
				},
				description: "Optional pseudo-class or state",
				composedFrom: [
					"COLON",
					"ALPHA",
					"ALPHANUMERIC_EXTENDED",
					"PAREN_OPEN",
					"PAREN_CLOSE"
				],
				fixtures: {
					passes: [
						{ input: "active" },
						{ input: "" },
						{ input: ":state(open)" }
					],
					fails: [{
						input: ":",
						reason: "missing name"
					}, {
						input: ":state(open",
						reason: "missing closing parenthesis"
					}]
				}
			},
			TOKEN_INLINE_CONTENT: {
				name: "TOKEN_INLINE_CONTENT",
				tier: 3,
				source: String.raw`[^}]*`,
				description: "Inline content (anything except closing brace)",
				fixtures: {
					passes: [
						{ input: "link text" },
						{ input: "" },
						{ input: "label|text" }
					],
					fails: [{
						input: "}",
						reason: "closing brace"
					}, {
						input: "link}text",
						reason: "contains a closing brace"
					}]
				}
			},
			CSSDOC_STRUCTURE_TAG: {
				name: "CSSDOC_STRUCTURE_TAG",
				grammarRule: "StructureBody",
				grammarSource: "cssdoc",
				grammarRelation: "related",
				tier: 3,
				source: String.raw`(?:@component|@variant|@modifier|@state|@part)`,
				description: "Structure tag keyword (@component, @variant, etc.)",
				fixtures: {
					passes: [
						{ input: "@component" },
						{ input: "@variant" },
						{ input: "@part" }
					],
					fails: [{
						input: "component",
						reason: "no @"
					}, {
						input: "@unknown",
						reason: "not a structure tag"
					}]
				}
			},
			CSSDOC_DEMO_URL: {
				name: "CSSDOC_DEMO_URL",
				grammarRule: "Url",
				grammarSource: "cssdoc",
				grammarRelation: "related",
				tier: 3,
				source: String.raw`(?<url>https?://[^\s]+)`,
				captures: { url: "URL" },
				description: "@demo URL",
				fixtures: {
					passes: [
						{ input: "https://example.com" },
						{ input: "http://localhost:3000" },
						{ input: "https://example.com/demo" }
					],
					fails: [
						{
							input: "example.com",
							reason: "missing protocol"
						},
						{
							input: "",
							reason: "empty"
						},
						{
							input: "ftp://example.com",
							reason: "unsupported protocol"
						}
					]
				}
			},
			TOKENIZER_INLINE_TAG: {
				name: "TOKENIZER_INLINE_TAG",
				tier: 3,
				pattern: (e) => `(?<inline>\\{(?<itag>@\\w+)${e("WORD_BOUNDARY")}${e("SPACE_TAB")}*(?<itext>${e("TOKEN_INLINE_CONTENT")})\\}?)`,
				description: "Inline tag tokenizer: {@tag content}. Used for capturing inline doc-comment tags.",
				composedFrom: [
					"WORD_BOUNDARY",
					"SPACE_TAB",
					"TOKEN_INLINE_CONTENT"
				],
				fixtures: {
					passes: [
						{
							input: "{@link https://example.com}",
							note: "with URL"
						},
						{
							input: "{@label foo}",
							note: "with label"
						},
						{ input: "{@link target" }
					],
					fails: [{
						input: "@link text",
						reason: "missing braces"
					}, {
						input: "{link target}",
						reason: "missing at sign"
					}]
				}
			},
			TOKENIZER_RECORD_TAG: {
				name: "TOKENIZER_RECORD_TAG",
				tier: 3,
				pattern: (e) => `(?<record>(?<rtag>@\\w+)${e("WORD_BOUNDARY")}${e("SPACE_TAB")}*(?<rname>${e("TOKEN_QUALIFIED_IDENTIFIER")})?)`,
				description: "Record tag tokenizer: @tag name or @tag name.name",
				composedFrom: [
					"WORD_BOUNDARY",
					"SPACE_TAB",
					"TOKEN_QUALIFIED_IDENTIFIER"
				],
				fixtures: {
					passes: [
						{ input: "@component button" },
						{ input: "@component button.variant" },
						{
							input: "@component",
							note: "optional name"
						}
					],
					fails: [{
						input: "component button",
						reason: "missing at sign"
					}, {
						input: "@component 123",
						reason: "name starts with a digit"
					}]
				}
			},
			TOKENIZER_MODIFIER_TAG: {
				name: "TOKENIZER_MODIFIER_TAG",
				tier: 3,
				pattern: (e) => `(?<modifier>(?<mtag>@\\w+)${e("WORD_BOUNDARY")}${e("SPACE_TAB")}*(?<mname>${e("TOKEN_MODIFIER_NAME")})?)`,
				description: "Modifier tag tokenizer: @tag -name",
				composedFrom: [
					"WORD_BOUNDARY",
					"SPACE_TAB",
					"TOKEN_MODIFIER_NAME"
				],
				fixtures: {
					passes: [
						{ input: "@modifier -dark" },
						{ input: "@modifier" },
						{ input: "@modifier color" }
					],
					fails: [{
						input: "modifier -dark",
						reason: "missing at sign"
					}, {
						input: "@modifier --dark",
						reason: "two leading dashes"
					}]
				}
			},
			TOKENIZER_PART_TAG: {
				name: "TOKENIZER_PART_TAG",
				tier: 3,
				pattern: (e) => `(?<part>(?<ptag>@\\w+)${e("WORD_BOUNDARY")}${e("SPACE_TAB")}*(?<pname>${e("TOKEN_CLASS_SELECTOR")})?)`,
				description: "Part tag tokenizer: @tag .name or @tag .name[attr]",
				composedFrom: [
					"WORD_BOUNDARY",
					"SPACE_TAB",
					"TOKEN_CLASS_SELECTOR"
				],
				fixtures: {
					passes: [
						{ input: "@part .button" },
						{ input: "@csspart .icon" },
						{ input: "@slot" }
					],
					fails: [{
						input: "part .button",
						reason: "missing at sign"
					}, {
						input: "@part .1button",
						reason: "name starts with a digit"
					}]
				}
			},
			TOKENIZER_PROPERTY_TAG: {
				name: "TOKENIZER_PROPERTY_TAG",
				tier: 3,
				pattern: (e) => `(?<property>(?<proptag>@\\w+)${e("WORD_BOUNDARY")}${e("SPACE_TAB")}*(?<propname>${e("TOKEN_CUSTOM_PROPERTY")})?)`,
				description: "Custom property tag tokenizer: @tag --name",
				composedFrom: [
					"WORD_BOUNDARY",
					"SPACE_TAB",
					"TOKEN_CUSTOM_PROPERTY"
				],
				fixtures: {
					passes: [
						{ input: "@property --color" },
						{ input: "@cssproperty --size" },
						{ input: "@property" }
					],
					fails: [{
						input: "property --color",
						reason: "missing at sign"
					}, {
						input: "@property --1color",
						reason: "name starts with a digit"
					}]
				}
			},
			TOKENIZER_REF_TAG: {
				name: "TOKENIZER_REF_TAG",
				tier: 3,
				pattern: (e) => `(?<ref>(?<reftag>@ref)${e("WORD_BOUNDARY")}${e("SPACE_TAB")}*(?<refnum>${e("TOKEN_REF_NUMBER")})?)`,
				description: "Ref tag tokenizer: @ref 1 or @ref 1.2",
				composedFrom: [
					"WORD_BOUNDARY",
					"SPACE_TAB",
					"TOKEN_REF_NUMBER"
				],
				fixtures: {
					passes: [
						{ input: "@ref 1" },
						{ input: "@ref 1.2" },
						{ input: "@ref" }
					],
					fails: [{
						input: "@ref abc",
						reason: "not a number"
					}, {
						input: "ref 1",
						reason: "missing at sign"
					}]
				}
			},
			TYPED_STRUCTURE_MEDIA: {
				name: "TYPED_STRUCTURE_MEDIA",
				tier: 3,
				pattern: (e) => {
					let t = e("AT_CHAR"), n = e("STRUCTURE_RECORD_KIND"), r = e("SPACE_TAB");
					return `${t}(${n})${r}+(${e("TOKEN_IDENTIFIER")})${r}*\\(${r}*(${e("TOKEN_CUSTOM_PROPERTY")})${r}*\\)`;
				},
				description: "Typed structure custom-media reference (@kind name (--profile))",
				composedFrom: [
					"AT_CHAR",
					"STRUCTURE_RECORD_KIND",
					"SPACE_TAB",
					"TOKEN_IDENTIFIER",
					"TOKEN_CUSTOM_PROPERTY"
				],
				fixtures: {
					passes: [
						{ input: "@component nav (--top-nav)" },
						{ input: "@utility spacing (--sizes)" },
						{ input: "@declaration tokens (--theme)" }
					],
					fails: [{
						input: "@unknown nav (--x)",
						reason: "unknown record kind"
					}, {
						input: "component nav (--x)",
						reason: "missing @"
					}]
				}
			},
			UNTYPED_STRUCTURE_MEDIA: {
				name: "UNTYPED_STRUCTURE_MEDIA",
				tier: 3,
				pattern: (e) => {
					let t = e("AT_CHAR"), n = e("SPACE_TAB");
					return `${t}(${e("TOKEN_IDENTIFIER")})${n}*\\(${n}*(${e("TOKEN_CUSTOM_PROPERTY")})${n}*\\)`;
				},
				description: "Untyped structure custom-media reference (@name (--profile))",
				composedFrom: [
					"AT_CHAR",
					"TOKEN_IDENTIFIER",
					"SPACE_TAB",
					"TOKEN_CUSTOM_PROPERTY"
				],
				fixtures: {
					passes: [
						{ input: "@sidebar (--layouts)" },
						{ input: "@custom-ref (--profile)" },
						{ input: "@nav (--compact)" }
					],
					fails: [{
						input: "sidebar (--x)",
						reason: "missing @"
					}, {
						input: "@sidebar",
						reason: "missing parentheses"
					}]
				}
			}
		}, b = (() => {
			let { FILE_EXTENSION: e, ...n } = d, r = {
				...l,
				FILE_EXTENSION: e,
				...f,
				...n,
				...p,
				...m,
				...h,
				...g,
				...v,
				...y
			};
			s(r);
			let i = o(r), a = {};
			for (let [e, n] of Object.entries(r)) {
				let r = i(e), o = n.flags || "";
				a[e] = {
					...n,
					name: e,
					source: r,
					...n.tier === 0 ? {} : { regex: t.as(r, o) }
				};
			}
			return a;
		})(), r(b.REGEX_METACHARACTER), b.REGEX_METACHARACTER.source, r(b.ALPHA), b.ALPHA.source, r(b.ALPHA_LOWER), b.ALPHA_LOWER.source, r(b.ALPHA_UPPER), b.ALPHA_UPPER.source, r(b.ALPHANUMERIC), b.ALPHANUMERIC.source, r(b.ALPHANUMERIC_EXTENDED), x = b.ALPHANUMERIC_EXTENDED.source, r(b.DIGIT), b.DIGIT.source, r(b.DASH), b.DASH.source, r(b.DOUBLE_DASH), b.DOUBLE_DASH.source, b.UNDERSCORE_CHAR.source, b.FORWARD_SLASH_CHAR.source, b.DOC_COMMENT_START_TEXT.source, b.COMMENT_END_TEXT.source, r(b.FORWARD_SLASH), b.FORWARD_SLASH.source, r(b.ASTERISK), b.ASTERISK.source, b.ASTERISK_CHAR.source, b.CARET_CHAR.source, b.DOLLAR_CHAR.source, b.TILDE_CHAR.source, b.AMPERSAND_CHAR.source, r(b.HEX_DIGIT), b.HEX_DIGIT.source, r(b.HEX_DIGIT_OR_WILDCARD), b.HEX_DIGIT_OR_WILDCARD.source, r(b.SPACE_TAB), S = b.SPACE_TAB.source, r(b.WORD_BOUNDARY), C = b.WORD_BOUNDARY.source, r(b.FILE_EXTENSION), b.FILE_EXTENSION.source, r(b.CSS_IDENTIFIER_START), b.CSS_IDENTIFIER_START.source, r(b.CSS_IDENTIFIER_CONT), b.CSS_IDENTIFIER_CONT.source, r(b.CSS_IDENTIFIER_CONT_NO_DASH), b.CSS_IDENTIFIER_CONT_NO_DASH.source, r(b.CSS_IDENTIFIER_START_WITH_DASH), b.CSS_IDENTIFIER_START_WITH_DASH.source, r(b.CSS_IDENTIFIER), b.CSS_IDENTIFIER.source, r(b.CSS_NAME), b.CSS_NAME.source, r(b.CSS_NUMBER), b.CSS_NUMBER.source, r(b.CSS_PERCENTAGE), b.CSS_PERCENTAGE.source, r(b.CSS_DIMENSION), b.CSS_DIMENSION.source, r(b.CSS_HASH_COLOR), b.CSS_HASH_COLOR.source, r(b.CSS_FUNCTION), b.CSS_FUNCTION.source, r(b.CSS_KEYWORD), b.CSS_KEYWORD.source, r(b.CSS_UNICODE_RANGE), b.CSS_UNICODE_RANGE.source, r(b.CSS_PROPERTY_NAME), b.CSS_PROPERTY_NAME.source, r(b.PSEUDO_SELECTOR_FUNCTIONAL), b.PSEUDO_SELECTOR_FUNCTIONAL.source, r(b.HTML_ELEMENT_NAME), b.HTML_ELEMENT_NAME.source, r(b.HTML_STANDARD_ELEMENT_NAME), b.HTML_STANDARD_ELEMENT_NAME.source, r(b.HTML_LOWERCASE_TAG_NAME_LIKE), b.HTML_LOWERCASE_TAG_NAME_LIKE.source, r(b.HTML_CUSTOM_ELEMENT_NAME), b.HTML_CUSTOM_ELEMENT_NAME.source, r(b.HTML_CUSTOM_ELEMENT_LIKE_NAME), b.HTML_CUSTOM_ELEMENT_LIKE_NAME.source, r(b.HTML_LIKE_TAG_NAME), b.HTML_LIKE_TAG_NAME.source, r(b.HTML_LIKE_DOTTED_TAG_NAME), b.HTML_LIKE_DOTTED_TAG_NAME.source, r(b.HTML_QUOTED_ATTRIBUTE_VALUE), b.HTML_QUOTED_ATTRIBUTE_VALUE.source, r(b.HTML_LIKE_CLASS_ATTRIBUTE_NAME), b.HTML_LIKE_CLASS_ATTRIBUTE_NAME.source, r(b.HTML_QUOTED_ATTRIBUTE), b.HTML_QUOTED_ATTRIBUTE.source, r(b.HTML_COMMENT), b.HTML_COMMENT.source, r(b.HTML_LIKE_STYLE_OPEN_TAG), b.HTML_LIKE_STYLE_OPEN_TAG.source, r(b.HTML_LIKE_STYLE_CLOSE_PREFIX), b.HTML_LIKE_STYLE_CLOSE_PREFIX.source, r(b.JAVASCRIPT_TAGGED_TEMPLATE_BOUNDARY), b.JAVASCRIPT_TAGGED_TEMPLATE_BOUNDARY.source, r(b.JAVASCRIPT_TAGGED_TEMPLATE_CHAIN_SEGMENT), b.JAVASCRIPT_TAGGED_TEMPLATE_CHAIN_SEGMENT.source, r(b.JAVASCRIPT_QUOTED_OR_TEMPLATE_LITERAL_LIKE), b.JAVASCRIPT_QUOTED_OR_TEMPLATE_LITERAL_LIKE.source, r(b.MARKDOWN_ATX_HEADING_PREFIX), b.MARKDOWN_ATX_HEADING_PREFIX.source, r(b.MARKDOWN_BACKTICK_FENCE), b.MARKDOWN_BACKTICK_FENCE.source, b.BACKTICK_CHAR.source.repeat(3), r(b.MARKDOWN_BACKTICK_FENCE_LINE_PREFIX), b.MARKDOWN_BACKTICK_FENCE_LINE_PREFIX.source, r(b.MARKDOWN_SINGLE_BACKTICK_CODE_SPAN), b.MARKDOWN_SINGLE_BACKTICK_CODE_SPAN.source, r(b.MARKDOWN_UNORDERED_LIST_MARKER), b.MARKDOWN_UNORDERED_LIST_MARKER.source, r(b.MARKDOWN_ORDERED_LIST_MARKER), b.MARKDOWN_ORDERED_LIST_MARKER.source, r(b.LESS_THAN), b.LESS_THAN.source, b.LESS_THAN_CHAR.source, r(b.GREATER_THAN), b.GREATER_THAN.source, b.GREATER_THAN_CHAR.source, r(b.RECORD_REFERENCE_NAME), b.RECORD_REFERENCE_NAME.source, r(b.CSSDOC_QUALIFIED_REFERENCE), b.CSSDOC_QUALIFIED_REFERENCE.source, r(b.CSSDOC_STRUCTURE_SLOT), b.CSSDOC_STRUCTURE_SLOT.source, r(b.COMMENT_START), w = b.COMMENT_START.source, r(b.DOC_COMMENT_START), b.DOC_COMMENT_START.source, r(b.COMMENT_END), b.COMMENT_END.source, r(b.COMMENT_LINE_MARKER), b.COMMENT_LINE_MARKER.source, r(b.COMMENT_LINE_PREFIX), b.COMMENT_LINE_PREFIX.source, r(b.WHITESPACE_RUN), b.WHITESPACE_RUN.source, r(b.CSSDOC_DIRECTIVE_KIND), T = b.CSSDOC_DIRECTIVE_KIND.source, r(b.CSS_CLASS_REFERENCE), b.CSS_CLASS_REFERENCE.source, r(b.CSSDOC_CUSTOM_STATE_SELECTOR), b.CSSDOC_CUSTOM_STATE_SELECTOR.source, r(b.CSSDOC_SHADOW_PART_SELECTOR), b.CSSDOC_SHADOW_PART_SELECTOR.source, r(b.CSSDOC_SCANNED_PSEUDO_SELECTOR), b.CSSDOC_SCANNED_PSEUDO_SELECTOR.source, r(b.CSSDOC_TYPED_STRUCTURE_REFERENCE), b.CSSDOC_TYPED_STRUCTURE_REFERENCE.source, r(b.CSSDOC_SHORTHAND_STRUCTURE_REFERENCE), b.CSSDOC_SHORTHAND_STRUCTURE_REFERENCE.source, r(b.CSSDOC_BASE_CLASS_NAME), b.CSSDOC_BASE_CLASS_NAME.source, r(b.CSSDOC_BASE_CLASS_REFERENCE), b.CSSDOC_BASE_CLASS_REFERENCE.source, r(b.CSSDOC_ELEMENT_TAG), b.CSSDOC_ELEMENT_TAG.source, r(b.CSS_CLASS_ATTRIBUTE_SELECTOR), b.CSS_CLASS_ATTRIBUTE_SELECTOR.source, r(b.CSSDOC_ATTRIBUTE_SELECTOR), b.CSSDOC_ATTRIBUTE_SELECTOR.source, r(b.CSSDOC_SELECTOR_TOKEN), b.CSSDOC_SELECTOR_TOKEN.source, r(b.CSSDOC_CUSTOM_PROPERTY_TAG_NAME), b.CSSDOC_CUSTOM_PROPERTY_TAG_NAME.source, r(b.CSSDOC_BLOCK_TAG_NAME), b.CSSDOC_BLOCK_TAG_NAME.source, r(b.CSSDOC_EXAMPLE_LABEL), b.CSSDOC_EXAMPLE_LABEL.source, r(b.CSSDOC_DESCRIPTION_SEPARATOR), b.CSSDOC_DESCRIPTION_SEPARATOR.source, r(b.CSSDOC_MODIFIER_ANNOTATION_PREFIX), b.CSSDOC_MODIFIER_ANNOTATION_PREFIX.source, r(b.CSSDOC_MODIFIER_REFERENCE), b.CSSDOC_MODIFIER_REFERENCE.source, r(b.CSSDOC_TAG_NAME), b.CSSDOC_TAG_NAME.source, r(b.CSSDOC_SELECTOR), b.CSSDOC_SELECTOR.source, r(b.CSSDOC_MODIFIER_NAME), b.CSSDOC_MODIFIER_NAME.source, r(b.CSSDOC_MODIFIER_ATTRIBUTE), b.CSSDOC_MODIFIER_ATTRIBUTE.source, r(b.CSSDOC_PSEUDO_SELECTOR), b.CSSDOC_PSEUDO_SELECTOR.source, r(b.CSSDOC_CARDINALITY), b.CSSDOC_CARDINALITY.source, r(b.CSSDOC_COMPONENT_REF), b.CSSDOC_COMPONENT_REF.source, r(b.CSSDOC_PART_NAME), b.CSSDOC_PART_NAME.source, r(b.CSSDOC_CSSPROP_NAME), b.CSSDOC_CSSPROP_NAME.source, r(b.CSSDOC_CSSSTATE_NAME), b.CSSDOC_CSSSTATE_NAME.source, r(b.CSSDOC_VARIANT_NAME), b.CSSDOC_VARIANT_NAME.source, r(b.CSSDOC_SLOT_NAME), b.CSSDOC_SLOT_NAME.source, r(b.CSSDOC_EXAMPLE_LANG), b.CSSDOC_EXAMPLE_LANG.source, b.EQUALS_CHAR.source, r(b.COLON), b.COLON.source, b.COLON_CHAR.source, r(b.DOT), b.DOT.source, b.DOT_CHAR.source, r(b.POUND), b.POUND.source, b.POUND_CHAR.source, b.AT_CHAR.source, r(b.AT), b.AT.source, b.PIPE_CHAR.source, r(b.PIPE), b.PIPE.source, r(b.PAREN_OPEN), b.PAREN_OPEN.source, b.PAREN_OPEN_CHAR.source, r(b.PAREN_CLOSE), b.PAREN_CLOSE.source, b.PAREN_CLOSE_CHAR.source, r(b.BRACE_OPEN), E = b.BRACE_OPEN.source, D = b.BRACE_OPEN_CHAR.source, r(b.BRACE_CLOSE), O = b.BRACE_CLOSE.source, k = b.BRACE_CLOSE_CHAR.source, r(b.BRACKET_OPEN), b.BRACKET_OPEN.source, b.BRACKET_OPEN_CHAR.source, r(b.BRACKET_CLOSE), b.BRACKET_CLOSE.source, b.BRACKET_CLOSE_CHAR.source, r(b.QUOTE_SINGLE), b.QUOTE_SINGLE.source, b.QUOTE_SINGLE_CHAR.source, r(b.QUOTE_DOUBLE), b.QUOTE_DOUBLE.source, b.QUOTE_DOUBLE_CHAR.source, b.BACKTICK_CHAR.source, b.BACKSLASH_CHAR.source, b.PLUS_CHAR.source, r(b.TOKEN_WHITESPACE), b.TOKEN_WHITESPACE.source, r(b.TOKEN_IDENTIFIER), b.TOKEN_IDENTIFIER.source, r(b.TOKEN_QUALIFIED_IDENTIFIER), b.TOKEN_QUALIFIED_IDENTIFIER.source, r(b.TOKEN_QUALIFIED_IDENTIFIER_OPTIONAL), b.TOKEN_QUALIFIED_IDENTIFIER_OPTIONAL.source, r(b.TOKEN_MODIFIER_NAME), b.TOKEN_MODIFIER_NAME.source, r(b.TOKEN_MODIFIER_NAME_OPTIONAL), b.TOKEN_MODIFIER_NAME_OPTIONAL.source, r(b.TOKEN_CLASS_SELECTOR), b.TOKEN_CLASS_SELECTOR.source, A = r(b.TOKEN_CLASS_SELECTOR_REQUIRED_DOT), b.TOKEN_CLASS_SELECTOR_REQUIRED_DOT.source, r(b.TOKEN_CLASS_SELECTOR_OPTIONAL), b.TOKEN_CLASS_SELECTOR_OPTIONAL.source, r(b.TOKEN_CUSTOM_PROPERTY), j = b.TOKEN_CUSTOM_PROPERTY.source, r(b.TOKEN_CUSTOM_PROPERTY_OPTIONAL), b.TOKEN_CUSTOM_PROPERTY_OPTIONAL.source, r(b.TOKEN_REF_NUMBER), b.TOKEN_REF_NUMBER.source, r(b.TOKEN_REF_NUMBER_OPTIONAL), b.TOKEN_REF_NUMBER_OPTIONAL.source, r(b.TOKEN_PSEUDO_CLASS), b.TOKEN_PSEUDO_CLASS.source, r(b.TOKEN_PSEUDO_CLASS_OPTIONAL), b.TOKEN_PSEUDO_CLASS_OPTIONAL.source, r(b.TOKEN_INLINE_CONTENT), b.TOKEN_INLINE_CONTENT.source, M = r(b.CSSDOC_STRUCTURE_TAG_KEYWORD), b.CSSDOC_STRUCTURE_TAG_KEYWORD.source, N = r(b.CSSDOC_ANY_TAG_KEYWORD), b.CSSDOC_ANY_TAG_KEYWORD.source, r(b.TAG_NAME_PLACEHOLDER), b.TAG_NAME_PLACEHOLDER.source, r(b.CSSDOC_STRUCTURE_TAG), b.CSSDOC_STRUCTURE_TAG.source, r(b.CSSDOC_DEMO_URL), b.CSSDOC_DEMO_URL.source, r(b.TOKENIZER_INLINE_TAG), P = b.TOKENIZER_INLINE_TAG.source, r(b.TOKENIZER_RECORD_TAG), F = b.TOKENIZER_RECORD_TAG.source, r(b.TOKENIZER_MODIFIER_TAG), I = b.TOKENIZER_MODIFIER_TAG.source, r(b.TOKENIZER_PART_TAG), L = b.TOKENIZER_PART_TAG.source, r(b.TOKENIZER_PROPERTY_TAG), R = b.TOKENIZER_PROPERTY_TAG.source, r(b.TOKENIZER_REF_TAG), z = b.TOKENIZER_REF_TAG.source, r(b.STRUCTURE_RECORD_KIND), b.STRUCTURE_RECORD_KIND.source, r(b.TYPED_STRUCTURE_MEDIA), b.TYPED_STRUCTURE_MEDIA.source, r(b.UNTYPED_STRUCTURE_MEDIA), b.UNTYPED_STRUCTURE_MEDIA.source;
	})))();
}
export { A as _, E as a, B as b, T as c, P as d, I as f, z as g, F as h, D as i, M as l, R as m, k as n, w as o, L as p, O as r, N as s, x as t, S as u, j as v, u as x, C as y };
