// \0rolldown/runtime.js
var e = Object.create, t = Object.defineProperty, n = Object.getOwnPropertyDescriptor, r = Object.getOwnPropertyNames, i = Object.getPrototypeOf, a = Object.prototype.hasOwnProperty, o = (e, t) => () => (t || (e((t = { exports: {} }).exports, t, t.exports), e = null), t.exports), s = (e, n) => {
	let r = {};
	for (var i in e) t(r, i, {
		get: e[i],
		enumerable: !0
	});
	return n || t(r, Symbol.toStringTag, { value: "Module" }), r;
}, c = (e, i, o, s) => {
	if (i && typeof i == "object" || typeof i == "function") for (var c = r(i), l = 0, u = c.length, d; l < u; l++) d = c[l], !a.call(e, d) && d !== o && t(e, d, {
		get: ((e) => i[e]).bind(null, d),
		enumerable: !(s = n(i, d)) || s.enumerable
	});
	return e;
}, l = (n, r, o) => (o = n == null ? {} : e(i(n)), c(r || !n || !n.__esModule || !a.call(n, "default") ? t(o, "default", {
	value: n,
	enumerable: !0
}) : o, n)), u = ((e, t) => new RegExp(e, t));
Object.assign(u, { as: u });
// ../packages/spec/dist/index.mjs
var d = [
	{
		name: "component",
		kind: "record",
		recordKind: "component",
		description: "Opens a component record with an explicit canonical name."
	},
	{
		name: "name",
		kind: "record",
		recordKind: "component",
		aliasFor: "component",
		description: "Alias for @component."
	},
	{
		name: "utility",
		kind: "record",
		recordKind: "utility",
		description: "Opens a utility record — a single-purpose class with no variants."
	},
	{
		name: "rule",
		kind: "record",
		recordKind: "component",
		aliasFor: "component",
		description: "Deprecated alias for @component."
	},
	{
		name: "declaration",
		kind: "record",
		recordKind: "declaration",
		description: "Opens a custom-property or custom-function declaration record."
	},
	{
		name: "layout",
		kind: "record",
		recordKind: "layout",
		description: "Opens a layout record — a container/grid pattern rather than a component."
	},
	{
		name: "selector",
		kind: "block",
		description: "Declares the record's base CSS selector when it isn't a plain class."
	},
	{
		name: "class",
		kind: "block",
		aliasFor: "selector",
		description: "Deprecated alias for @selector."
	},
	{
		name: "summary",
		kind: "block",
		description: "A one-line description of the record."
	},
	{
		name: "stage",
		kind: "block",
		description: "Sets release maturity: alpha, beta, experimental, or stable."
	},
	{
		name: "visibility",
		kind: "block",
		description: "Sets output visibility: public or internal."
	},
	{
		name: "remarks",
		kind: "block",
		description: "Extended prose beyond the @summary."
	},
	{
		name: "privateRemarks",
		kind: "block",
		description: "Internal prose stripped from public output."
	},
	{
		name: "todo",
		kind: "block",
		allowMultiple: !0,
		description: "An internal to-do note."
	},
	{
		name: "deprecated",
		kind: "block",
		description: "Marks the record deprecated, with an optional replacement note."
	},
	{
		name: "example",
		kind: "block",
		allowMultiple: !0,
		description: "A usage example."
	},
	{
		name: "see",
		kind: "block",
		allowMultiple: !0,
		description: "A related link or reference."
	},
	{
		name: "since",
		kind: "block",
		description: "The version the record was introduced in."
	},
	{
		name: "group",
		kind: "block",
		description: "Groups the record under a category heading."
	},
	{
		name: "category",
		kind: "block",
		aliasFor: "group",
		description: "Alias for @group."
	},
	{
		name: "defaultValue",
		kind: "block",
		description: "The default value of a property/token."
	},
	{
		name: "annotations",
		kind: "block",
		description: "A legend defining numbered @ref callouts used elsewhere in the record."
	},
	{
		name: "ref",
		kind: "block",
		allowMultiple: !0,
		description: "A numbered reference into the @annotations legend."
	},
	{
		name: "readonly",
		kind: "block",
		description: "Marks the record's properties as fixed once set."
	},
	{
		name: "global",
		kind: "block",
		description: "Marks a modifier as applying to any record kind."
	},
	{
		name: "interaction",
		kind: "block",
		description: "Marks a modifier as a JS-toggled hook with no CSS declarations of its own."
	},
	{
		name: "alias",
		kind: "block",
		description: "Marks a modifier as a pure rename of a canonical one."
	},
	{
		name: "preventExtensions",
		kind: "block",
		description: "Disallows adding new properties beyond those already declared."
	},
	{
		name: "noextend",
		kind: "block",
		aliasFor: "preventExtensions",
		description: "Alias for @preventExtensions."
	},
	{
		name: "sealed",
		kind: "block",
		description: "Disallows resetting declared properties with CSS-wide keywords."
	},
	{
		name: "frozen",
		kind: "block",
		description: "Combines @readonly and @sealed."
	},
	{
		name: "modifier",
		kind: "block",
		allowMultiple: !0,
		argument: "modifier-name",
		description: "Documents a BEM-style modifier class."
	},
	{
		name: "part",
		kind: "block",
		allowMultiple: !0,
		argument: "part-name",
		description: "Documents a structural part/element of the component."
	},
	{
		name: "csspart",
		kind: "block",
		allowMultiple: !0,
		argument: "part-name",
		description: "Documents a shadow-DOM exposed part (::part())."
	},
	{
		name: "cssproperty",
		kind: "block",
		allowMultiple: !0,
		argument: "custom-property",
		description: "Documents a consumed or declared custom property."
	},
	{
		name: "property",
		kind: "block",
		allowMultiple: !0,
		aliasFor: "cssproperty",
		argument: "custom-property",
		description: "Alias for @cssproperty."
	},
	{
		name: "cssstate",
		kind: "block",
		allowMultiple: !0,
		description: "Documents a component state: a :state(), a native pseudo-class, or an ARIA/data-* attribute."
	},
	{
		name: "pseudo",
		kind: "block",
		allowMultiple: !0,
		description: "Documents a native pseudo-element the component styles (::before, ::marker…)."
	},
	{
		name: "wrapper",
		kind: "block",
		allowMultiple: !0,
		argument: "part-name",
		description: "Documents an optional-ancestor wrapper named in @structure."
	},
	{
		name: "slot",
		kind: "block",
		allowMultiple: !0,
		argument: "part-name",
		description: "Documents a <slot> the component exposes."
	},
	{
		name: "tokens",
		kind: "block",
		allowMultiple: !0,
		argument: "custom-property",
		description: "Documents a design token (custom property) the component consumes."
	},
	{
		name: "function",
		kind: "block",
		allowMultiple: !0,
		description: "Documents a custom CSS function."
	},
	{
		name: "keyframes",
		kind: "block",
		allowMultiple: !0,
		description: "Documents a @keyframes animation."
	},
	{
		name: "animation",
		kind: "block",
		allowMultiple: !0,
		aliasFor: "keyframes",
		description: "Alias for @keyframes."
	},
	{
		name: "layer",
		kind: "block",
		allowMultiple: !0,
		description: "Documents a @layer the component participates in."
	},
	{
		name: "container",
		kind: "block",
		allowMultiple: !0,
		description: "Documents a @container query the component responds to."
	},
	{
		name: "supports",
		kind: "block",
		allowMultiple: !0,
		description: "Documents an @supports feature query the component relies on."
	},
	{
		name: "media",
		kind: "block",
		allowMultiple: !0,
		description: "Documents an @media query the component responds to."
	},
	{
		name: "responsive",
		kind: "block",
		allowMultiple: !0,
		aliasFor: "media",
		description: "Alias for @media."
	},
	{
		name: "a11y",
		kind: "block",
		allowMultiple: !0,
		description: "Accessibility notes for the component."
	},
	{
		name: "accessibility",
		kind: "block",
		allowMultiple: !0,
		aliasFor: "a11y",
		description: "Alias for @a11y."
	},
	{
		name: "structure",
		kind: "block",
		description: "The component's DOM shape, authored as a nested selector tree."
	},
	{
		name: "element",
		kind: "block",
		allowMultiple: !0,
		description: "An HTML element the component may render as."
	},
	{
		name: "demo",
		kind: "block",
		description: "A link to a live demo."
	},
	{
		name: "usage",
		kind: "block",
		description: "Guidance on when and how to use the component."
	},
	{
		name: "compat",
		kind: "block",
		allowMultiple: !0,
		description: "A browser/engine compatibility note."
	},
	{
		name: "related",
		kind: "block",
		allowMultiple: !0,
		description: "A loosely related record (see-also)."
	},
	{
		name: "memberOf",
		kind: "block",
		description: "Declares this record as a member of a parent record."
	},
	{
		name: "members",
		kind: "block",
		description: "Declares a parent's members directly, comma-separated."
	},
	{
		name: "member",
		kind: "block",
		allowMultiple: !0,
		description: "Declares one member record on a parent, optionally private."
	},
	{
		name: "alpha",
		kind: "modifier",
		description: "Legacy alias for `@stage alpha`."
	},
	{
		name: "beta",
		kind: "modifier",
		description: "Legacy alias for `@stage beta`."
	},
	{
		name: "experimental",
		kind: "modifier",
		description: "Legacy alias for `@stage experimental`."
	},
	{
		name: "internal",
		kind: "modifier",
		description: "Legacy alias for `@visibility internal`."
	},
	{
		name: "public",
		kind: "modifier",
		description: "Legacy alias for `@visibility public`."
	},
	{
		name: "stable",
		kind: "modifier",
		description: "Legacy alias for `@stage stable`."
	},
	{
		name: "link",
		kind: "inline",
		description: "An inline link to another record or a URL."
	},
	{
		name: "inheritDoc",
		kind: "inline",
		description: "Inherits prose from another record."
	},
	{
		name: "label",
		kind: "inline",
		description: "An inline label for a @structure/@example annotation."
	}
], f = d.map((e) => e.name), p = {
	"main-root": ["html"],
	"document-metadata": [
		"base",
		"head",
		"link",
		"meta",
		"style",
		"title"
	],
	"sectioning-root": ["body"],
	"content-sectioning": [
		"address",
		"article",
		"aside",
		"footer",
		"header",
		"h1",
		"h2",
		"h3",
		"h4",
		"h5",
		"h6",
		"hgroup",
		"main",
		"nav",
		"search",
		"section"
	],
	"text-content": [
		"blockquote",
		"dd",
		"div",
		"dl",
		"dt",
		"figcaption",
		"figure",
		"hr",
		"li",
		"menu",
		"ol",
		"p",
		"pre",
		"ul"
	],
	"inline-text-semantics": /* @__PURE__ */ "a.abbr.b.bdi.bdo.br.cite.code.data.dfn.em.i.kbd.mark.q.rp.rt.ruby.s.samp.small.span.strong.sub.sup.time.u.var.wbr".split("."),
	"image-and-multimedia": [
		"area",
		"audio",
		"img",
		"map",
		"track",
		"video"
	],
	"embedded-content": [
		"embed",
		"fencedframe",
		"iframe",
		"object",
		"picture",
		"source"
	],
	"svg-and-mathml": ["svg", "math"],
	scripting: [
		"canvas",
		"noscript",
		"script"
	],
	"demarcating-edits": ["del", "ins"],
	"table-content": [
		"caption",
		"col",
		"colgroup",
		"table",
		"tbody",
		"td",
		"tfoot",
		"th",
		"thead",
		"tr"
	],
	forms: [
		"button",
		"datalist",
		"fieldset",
		"form",
		"input",
		"label",
		"legend",
		"meter",
		"optgroup",
		"option",
		"output",
		"progress",
		"select",
		"selectedcontent",
		"textarea"
	],
	"interactive-elements": [
		"details",
		"dialog",
		"geolocation",
		"summary"
	],
	"web-components": ["slot", "template"],
	"obsolete-and-deprecated-elements": [
		"acronym",
		"big",
		"center",
		"content",
		"dir",
		"font",
		"frame",
		"frameset",
		"image",
		"marquee",
		"menuitem",
		"nobr",
		"noembed",
		"noframes",
		"param",
		"plaintext",
		"rb",
		"rtc",
		"shadow",
		"strike",
		"tt",
		"xmp"
	]
}, m = [...new Set(Object.values(p).flatMap((e) => e))].toSorted((e, t) => e.localeCompare(t)), h = String.raw`[\\^$.|?*+()[\]{}]`, g = {
	REGEX_METACHARACTER: {
		name: "REGEX_METACHARACTER",
		tier: 0,
		source: h,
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
			fails: [{
				input: " ",
				reason: "space"
			}, {
				input: "",
				reason: "empty"
			}]
		}
	},
	DIGIT: {
		name: "DIGIT",
		grammarRule: "Digit",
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
			fails: [{
				input: "-",
				reason: "single dash"
			}, {
				input: "",
				reason: "empty"
			}]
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
			fails: [{
				input: "\n",
				reason: "newline"
			}, {
				input: "",
				reason: "empty"
			}]
		}
	},
	WORD_BOUNDARY: {
		name: "WORD_BOUNDARY",
		tier: 0,
		source: String.raw`\b`,
		description: "Zero-width word boundary",
		fixtures: {
			passes: [{
				input: "a ",
				note: "boundary after word char"
			}],
			fails: [{
				input: "aa",
				reason: "no boundary between letters"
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
				{ input: "🎨" }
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
				{ input: "🎨" }
			],
			fails: [{
				input: " ",
				reason: "space"
			}, {
				input: "",
				reason: "empty"
			}]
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
				{ input: "🎨" }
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
				{ input: "🎨" }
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
			}]
		}
	}
}, _ = (e, t = "none") => {
	let n = e.source;
	(t === "start" || t === "start-end") && (n = `^${n}`), (t === "end" || t === "start-end") && (n = `${n}$`);
	let r = e.flags.includes("g") ? e.flags : e.flags + "g";
	return u.as(n, r);
};
function v(e) {
	return e.regex ? e.regex : u.as(e.source, e.flags || "");
}
function y(e) {
	return u.as(h).test(e) ? `\\${e}` : e;
}
function b(e) {
	let t = u.as(h, "gu");
	return e.replace(t, "\\$&");
}
function x(e, t) {
	return y(e(t));
}
function S(e) {
	let t = e.BRACKET_OPEN_CHAR?.source || "[", n = e.BRACKET_CLOSE_CHAR?.source || "]";
	return (r, i) => {
		let a = e[r];
		if (!a) throw Error(`Pattern not found: ${r}`);
		if (a.source) return i && a.source.startsWith(t) && a.source.endsWith(n) ? a.source.slice(t.length, -n.length) : a.source;
		if (a.pattern) return a.pattern(S(e), i);
		throw Error(`No source or pattern for ${r}`);
	};
}
function ee(e) {
	let t = S(e);
	for (let n of Object.values(e)) !n.source && n.pattern && (n.source = n.pattern(t, !1));
}
var te = {
	CSS_IDENTIFIER: {
		name: "CSS_IDENTIFIER",
		grammarRule: "ident",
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
			fails: [{
				input: "-my-class",
				reason: "cannot start with dash"
			}, {
				input: "",
				reason: "empty"
			}]
		}
	},
	CSS_NAME: {
		name: "CSS_NAME",
		grammarRule: "name",
		tier: 1,
		pattern: (e) => `(?<name>${e("CSS_IDENTIFIER_START")}${e("CSS_IDENTIFIER_CONT_NO_DASH")}*)`,
		captures: { name: "CSS name without dashes" },
		description: "CSS name",
		composedFrom: ["CSS_IDENTIFIER_START", "CSS_IDENTIFIER_CONT_NO_DASH"],
		fixtures: {
			passes: [{
				input: "background",
				note: "simple"
			}, {
				input: "color",
				note: "simple"
			}],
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
			fails: [{
				input: "a",
				reason: "not a number"
			}, {
				input: "",
				reason: "empty"
			}]
		}
	},
	CSS_PERCENTAGE: {
		name: "CSS_PERCENTAGE",
		grammarRule: "percentage",
		tier: 1,
		pattern: (e) => {
			let t = e("DIGIT", !0);
			return `(?<value>${`[${t}]+(?:\\.[${t}]+)?`})%`;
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
			fails: [{
				input: "50",
				reason: "missing %"
			}, {
				input: "",
				reason: "empty"
			}]
		}
	},
	CSS_DIMENSION: {
		name: "CSS_DIMENSION",
		grammarRule: "dimension",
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
			passes: [{
				input: "16px",
				note: "pixels"
			}, {
				input: "2.5em",
				note: "decimal em"
			}],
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
			fails: [{
				input: "rgb)",
				reason: "closing paren"
			}, {
				input: "",
				reason: "empty"
			}]
		}
	},
	CSS_KEYWORD: {
		name: "CSS_KEYWORD",
		grammarRule: "keyword",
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
			fails: [{
				input: "normal",
				reason: "not a reserved keyword"
			}, {
				input: "",
				reason: "empty"
			}]
		}
	},
	CSS_UNICODE_RANGE: {
		name: "CSS_UNICODE_RANGE",
		grammarRule: "unicode-range",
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
			fails: [{
				input: "-color",
				reason: "single dash not valid"
			}, {
				input: "",
				reason: "empty"
			}]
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
	},
	HTML_ELEMENT_NAME: {
		name: "HTML_ELEMENT_NAME",
		tier: 1,
		source: String.raw`[a-z][a-z0-9-]*`,
		description: "HTML element name (lowercase letters, digits, hyphens)",
		fixtures: {
			passes: [
				{ input: "div" },
				{ input: "button" },
				{ input: "my-element" },
				{ input: "h1" }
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
					input: "",
					reason: "empty"
				}
			]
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
	AT: {
		name: "AT",
		tier: 1,
		pattern: (e) => e("AT_CHAR"),
		description: "At sign (regex pattern)",
		composedFrom: ["AT_CHAR"],
		fixtures: {
			passes: [{ input: "@" }],
			fails: [{
				input: "#",
				reason: "hash"
			}]
		}
	},
	PIPE: {
		name: "PIPE",
		tier: 1,
		pattern: (e) => x(e, "PIPE_CHAR"),
		description: "Pipe (regex pattern)",
		composedFrom: ["PIPE_CHAR"],
		fixtures: {
			passes: [{ input: "|" }],
			fails: [{
				input: "-",
				reason: "dash"
			}]
		}
	},
	PAREN_OPEN: {
		name: "PAREN_OPEN",
		tier: 1,
		pattern: (e) => x(e, "PAREN_OPEN_CHAR"),
		description: "Opening parenthesis (regex pattern)",
		composedFrom: ["PAREN_OPEN_CHAR"],
		fixtures: {
			passes: [{ input: "(" }],
			fails: [{
				input: ")",
				reason: "closing"
			}]
		}
	},
	PAREN_CLOSE: {
		name: "PAREN_CLOSE",
		tier: 1,
		pattern: (e) => x(e, "PAREN_CLOSE_CHAR"),
		description: "Closing parenthesis (regex pattern)",
		composedFrom: ["PAREN_CLOSE_CHAR"],
		fixtures: {
			passes: [{ input: ")" }],
			fails: [{
				input: "(",
				reason: "opening"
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
			}]
		}
	},
	DOT: {
		name: "DOT",
		tier: 1,
		pattern: (e) => x(e, "DOT_CHAR"),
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
		pattern: (e) => x(e, "BRACKET_OPEN_CHAR"),
		description: "Opening square bracket (regex pattern)",
		composedFrom: ["BRACKET_OPEN_CHAR"],
		fixtures: {
			passes: [{ input: "[" }],
			fails: [{
				input: "]",
				reason: "closing"
			}]
		}
	},
	BRACKET_CLOSE: {
		name: "BRACKET_CLOSE",
		tier: 1,
		pattern: (e) => x(e, "BRACKET_CLOSE_CHAR"),
		description: "Closing square bracket (regex pattern)",
		composedFrom: ["BRACKET_CLOSE_CHAR"],
		fixtures: {
			passes: [{ input: "]" }],
			fails: [{
				input: "[",
				reason: "opening"
			}]
		}
	},
	QUOTE_SINGLE: {
		name: "QUOTE_SINGLE",
		tier: 1,
		pattern: (e) => x(e, "QUOTE_SINGLE_CHAR"),
		description: "Single quote (regex pattern)",
		composedFrom: ["QUOTE_SINGLE_CHAR"],
		fixtures: {
			passes: [{ input: "'" }],
			fails: [{
				input: "\"",
				reason: "double quote"
			}]
		}
	},
	QUOTE_DOUBLE: {
		name: "QUOTE_DOUBLE",
		tier: 1,
		pattern: (e) => x(e, "QUOTE_DOUBLE_CHAR"),
		description: "Double quote (regex pattern)",
		composedFrom: ["QUOTE_DOUBLE_CHAR"],
		fixtures: {
			passes: [{ input: "\"" }],
			fails: [{
				input: "'",
				reason: "single quote"
			}]
		}
	},
	BRACE_OPEN: {
		name: "BRACE_OPEN",
		tier: 1,
		pattern: (e) => x(e, "BRACE_OPEN_CHAR"),
		description: "Opening brace (regex pattern)",
		composedFrom: ["BRACE_OPEN_CHAR"],
		fixtures: {
			passes: [{ input: "{" }],
			fails: [{
				input: "}",
				reason: "closing"
			}]
		}
	},
	BRACE_CLOSE: {
		name: "BRACE_CLOSE",
		tier: 1,
		pattern: (e) => x(e, "BRACE_CLOSE_CHAR"),
		description: "Closing brace (regex pattern)",
		composedFrom: ["BRACE_CLOSE_CHAR"],
		fixtures: {
			passes: [{ input: "}" }],
			fails: [{
				input: "{",
				reason: "opening"
			}]
		}
	}
}, C = {
	optional: "optional",
	opt: "optional",
	many: "many",
	"one-or-more": "one-or-more",
	more: "one-or-more"
}, ne = {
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
			passes: [{ input: ":state(open)" }, { input: ":state( -x )" }],
			fails: [{
				input: ":state()",
				reason: "missing state name"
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
			passes: [{ input: "::part(label)" }, { input: "::part( -x )" }],
			fails: [{
				input: ":part(label)",
				reason: "single colon"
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
			}]
		}
	},
	CSSDOC_TYPED_STRUCTURE_REFERENCE: {
		name: "CSSDOC_TYPED_STRUCTURE_REFERENCE",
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
			passes: [{ input: "component menu.item:compact private" }, { input: "utility spacing" }],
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
			passes: [{ input: "menu.item:compact private" }, { input: "spacing" }],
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
			passes: [{ input: ".button" }, { input: "._part2" }],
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
		pattern: (e) => String.raw`${e("LESS_THAN")}?\s*(${e("HTML_ELEMENT_NAME")})\s*${e("GREATER_THAN")}?`,
		flags: "u",
		description: "Element name in an element tag, with independently optional angle brackets",
		composedFrom: [
			"LESS_THAN",
			"HTML_ELEMENT_NAME",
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
		grammarRule: "TagName",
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
		tier: 2,
		pattern: (e) => `(?<selector>${`(?:${e("CSS_IDENTIFIER_START_WITH_DASH")}${e("CSS_IDENTIFIER_CONT")}*|[.#\\[\\]:~+>\\s])`}+)`,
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
			fails: [{
				input: "",
				reason: "empty"
			}]
		}
	},
	CSSDOC_MODIFIER_NAME: {
		name: "CSSDOC_MODIFIER_NAME",
		grammarRule: "ModifierName",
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
		grammarRule: "ModifierAttribute",
		tier: 2,
		pattern: (e) => `\\[(?<attr>[${e("ALPHA", !0)}]+)\\s*=\\s*(?<value>[^\\]]+)\\]`,
		captures: {
			attr: "Attribute name",
			value: "Attribute value"
		},
		description: "Modifier with attribute selector",
		composedFrom: ["ALPHA"],
		fixtures: {
			passes: [{ input: "[type=button]" }, {
				input: "[role = tab]",
				note: "with spaces"
			}],
			fails: [{
				input: "[type]",
				reason: "missing value"
			}, {
				input: "",
				reason: "empty"
			}]
		}
	},
	CSSDOC_PSEUDO_SELECTOR: {
		name: "CSSDOC_PSEUDO_SELECTOR",
		grammarRule: "PseudoSelector",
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
			fails: [{
				input: "before",
				reason: "missing colon"
			}, {
				input: "",
				reason: "empty"
			}]
		}
	},
	CSSDOC_CARDINALITY: {
		name: "CSSDOC_CARDINALITY",
		grammarRule: "Cardinality",
		tier: 2,
		pattern: (e) => {
			let t = Object.keys(C).join("|"), n = Object.entries(C).filter(([, e]) => e === "one-or-more").map(([e]) => e).join("|"), r = e("DIGIT"), i = e("COLON"), a = e("DASH");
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
			passes: [{ input: "@structure" }, { input: "@component" }],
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
		source: String.raw`(?:component|name|utility|rule|declaration|layout)`,
		description: "Structure record kind (component, name, utility, rule, declaration, or layout)",
		fixtures: {
			passes: [
				{ input: "component" },
				{ input: "name" },
				{ input: "utility" },
				{ input: "rule" },
				{ input: "declaration" },
				{ input: "layout" }
			],
			fails: [{
				input: "unknown",
				reason: "not a valid record kind"
			}, {
				input: "button",
				reason: "not a record kind"
			}]
		}
	}
}, re = {
	CSSDOC_COMPONENT_REF: {
		name: "CSSDOC_COMPONENT_REF",
		grammarRule: "ComponentRef",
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
		tier: 3,
		pattern: (e) => `(?<name>${e("CSS_IDENTIFIER_START")}${e("CSS_IDENTIFIER_CONT")}*)`,
		captures: { name: "Part name" },
		description: "Part name",
		composedFrom: ["CSS_IDENTIFIER_START", "CSS_IDENTIFIER_CONT"],
		fixtures: {
			passes: [{ input: "button" }, { input: "my-part" }],
			fails: [{
				input: "-part",
				reason: "starts with dash"
			}, {
				input: "",
				reason: "empty"
			}]
		}
	},
	CSSDOC_CSSPROP_NAME: {
		name: "CSSDOC_CSSPROP_NAME",
		grammarRule: "CssPropertyName",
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
			passes: [{ input: "background-color" }, { input: "--my-color" }],
			fails: [{
				input: "-color",
				reason: "single dash not valid"
			}, {
				input: "",
				reason: "empty"
			}]
		}
	},
	CSSDOC_CSSSTATE_NAME: {
		name: "CSSDOC_CSSSTATE_NAME",
		grammarRule: "CssStateName",
		tier: 3,
		pattern: (e) => `(?<name>${e("CSS_IDENTIFIER_START")}${e("CSS_IDENTIFIER_CONT")}*)`,
		captures: { name: "State name" },
		description: "State name",
		composedFrom: ["CSS_IDENTIFIER_START", "CSS_IDENTIFIER_CONT"],
		fixtures: {
			passes: [{ input: "active" }, { input: "my-state" }],
			fails: [{
				input: "-state",
				reason: "starts with dash"
			}, {
				input: "",
				reason: "empty"
			}]
		}
	},
	CSSDOC_VARIANT_NAME: {
		name: "CSSDOC_VARIANT_NAME",
		grammarRule: "VariantName",
		tier: 3,
		pattern: (e) => `(?<name>${e("CSS_IDENTIFIER_START")}${e("CSS_IDENTIFIER_CONT")}*)`,
		captures: { name: "Variant name" },
		description: "Variant name",
		composedFrom: ["CSS_IDENTIFIER_START", "CSS_IDENTIFIER_CONT"],
		fixtures: {
			passes: [{ input: "default" }, { input: "button-group" }],
			fails: [{
				input: "-variant",
				reason: "starts with dash"
			}, {
				input: "",
				reason: "empty"
			}]
		}
	},
	CSSDOC_SLOT_NAME: {
		name: "CSSDOC_SLOT_NAME",
		grammarRule: "SlotName",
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
		grammarRule: "ExampleLanguage",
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
			fails: [{
				input: "python",
				reason: "not a web language"
			}, {
				input: "",
				reason: "empty"
			}]
		}
	},
	TOKEN_WHITESPACE: {
		name: "TOKEN_WHITESPACE",
		tier: 3,
		source: String.raw`[ \t]*`,
		description: "Horizontal whitespace (space or tab)",
		fixtures: {
			passes: [{ input: " " }, { input: "	" }],
			fails: [{
				input: "\n",
				reason: "newline"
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
			passes: [{ input: "name" }, { input: "menu.item" }],
			fails: [{
				input: "menu.",
				reason: "trailing dot"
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
			passes: [{ input: "name" }, { input: "" }],
			fails: []
		}
	},
	TOKEN_MODIFIER_NAME: {
		name: "TOKEN_MODIFIER_NAME",
		tier: 3,
		pattern: (e) => `-?[${e("ALPHA", !0)}](?:${e("ALPHANUMERIC_EXTENDED")})*`,
		description: "Modifier name (optional leading dash)",
		composedFrom: ["ALPHA", "ALPHANUMERIC_EXTENDED"],
		fixtures: {
			passes: [{ input: "name" }, { input: "-name" }],
			fails: [{
				input: "",
				reason: "empty"
			}]
		}
	},
	TOKEN_MODIFIER_NAME_OPTIONAL: {
		name: "TOKEN_MODIFIER_NAME_OPTIONAL",
		tier: 3,
		pattern: (e) => `(?:-?[${e("ALPHA", !0)}](?:${e("ALPHANUMERIC_EXTENDED")})*)?`,
		description: "Optional modifier name",
		composedFrom: ["ALPHA", "ALPHANUMERIC_EXTENDED"],
		fixtures: {
			passes: [{ input: "name" }, { input: "" }],
			fails: []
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
			passes: [{ input: "name" }, { input: ".name" }],
			fails: [{
				input: "",
				reason: "empty"
			}]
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
			passes: [{ input: ".name" }],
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
			passes: [{ input: "name" }, { input: "" }],
			fails: []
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
			passes: [{ input: "--color" }],
			fails: [{
				input: "color",
				reason: "no dash"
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
			passes: [{ input: "--color" }, { input: "" }],
			fails: []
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
			fails: [{
				input: "",
				reason: "empty"
			}, {
				input: ".",
				reason: "just a dot"
			}]
		}
	},
	TOKEN_REF_NUMBER_OPTIONAL: {
		name: "TOKEN_REF_NUMBER_OPTIONAL",
		tier: 3,
		pattern: (e) => `(?:(?:${e("DIGIT")})+${e("DOT")}?)?`,
		description: "Optional numeric reference",
		composedFrom: ["DIGIT", "DOT"],
		fixtures: {
			passes: [{ input: "1" }, { input: "" }],
			fails: []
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
			fails: [{
				input: "",
				reason: "empty"
			}]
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
			passes: [{ input: "active" }, { input: "" }],
			fails: []
		}
	},
	TOKEN_INLINE_CONTENT: {
		name: "TOKEN_INLINE_CONTENT",
		tier: 3,
		source: String.raw`[^}]*`,
		description: "Inline content (anything except closing brace)",
		fixtures: {
			passes: [{ input: "link text" }],
			fails: []
		}
	},
	CSSDOC_STRUCTURE_TAG: {
		name: "CSSDOC_STRUCTURE_TAG",
		grammarRule: "StructureTagName",
		tier: 3,
		source: String.raw`(?:@component|@variant|@modifier|@state|@part)`,
		description: "Structure tag keyword (@component, @variant, etc.)",
		fixtures: {
			passes: [{ input: "@component" }, { input: "@variant" }],
			fails: [{
				input: "component",
				reason: "no @"
			}]
		}
	},
	CSSDOC_DEMO_URL: {
		name: "CSSDOC_DEMO_URL",
		grammarRule: "DemoURL",
		tier: 3,
		source: String.raw`(?<url>https?://[^\s]+)`,
		captures: { url: "URL" },
		description: "@demo URL",
		fixtures: {
			passes: [{ input: "https://example.com" }, { input: "http://localhost:3000" }],
			fails: [{
				input: "example.com",
				reason: "missing protocol"
			}, {
				input: "",
				reason: "empty"
			}]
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
			passes: [{
				input: "{@link https://example.com}",
				note: "with URL"
			}, {
				input: "{@label foo}",
				note: "with label"
			}],
			fails: [{
				input: "@link text",
				reason: "missing braces"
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
			fails: []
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
			passes: [{ input: "@modifier -dark" }, { input: "@modifier" }],
			fails: []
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
			fails: []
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
			passes: [{ input: "@property --color" }, { input: "@cssproperty --size" }],
			fails: []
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
			passes: [{ input: "@ref 1" }, { input: "@ref 1.2" }],
			fails: [{
				input: "@ref abc",
				reason: "not a number"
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
			passes: [{ input: "@component nav (--top-nav)" }, { input: "@utility spacing (--sizes)" }],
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
			passes: [{ input: "@sidebar (--layouts)" }, { input: "@custom-ref (--profile)" }],
			fails: [{
				input: "sidebar (--x)",
				reason: "missing @"
			}, {
				input: "@sidebar",
				reason: "missing parentheses"
			}]
		}
	}
}, w = (() => {
	let e = {
		...g,
		...te,
		...ne,
		...re
	};
	ee(e);
	let t = S(e), n = {};
	for (let [r, i] of Object.entries(e)) {
		let e = t(r), a = i.flags || "";
		n[r] = {
			...i,
			name: r,
			source: e,
			...i.tier === 0 ? {} : { regex: u.as(e, a) }
		};
	}
	return n;
})();
v(w.REGEX_METACHARACTER), w.REGEX_METACHARACTER.source, v(w.ALPHA);
var ie = w.ALPHA.source;
v(w.ALPHA_LOWER), w.ALPHA_LOWER.source, v(w.ALPHA_UPPER), w.ALPHA_UPPER.source, v(w.ALPHANUMERIC);
var ae = w.ALPHANUMERIC.source;
v(w.ALPHANUMERIC_EXTENDED);
var T = w.ALPHANUMERIC_EXTENDED.source;
v(w.DIGIT);
var oe = w.DIGIT.source;
v(w.DASH);
var E = w.DASH.source;
v(w.DOUBLE_DASH);
var se = w.DOUBLE_DASH.source, ce = w.UNDERSCORE_CHAR.source;
v(w.FORWARD_SLASH);
var le = w.FORWARD_SLASH.source;
v(w.ASTERISK);
var ue = w.ASTERISK.source, D = w.ASTERISK_CHAR.source, de = w.CARET_CHAR.source, fe = w.DOLLAR_CHAR.source, pe = w.TILDE_CHAR.source;
w.AMPERSAND_CHAR.source, v(w.HEX_DIGIT), w.HEX_DIGIT.source, v(w.HEX_DIGIT_OR_WILDCARD), w.HEX_DIGIT_OR_WILDCARD.source, v(w.SPACE_TAB);
var me = w.SPACE_TAB.source;
v(w.WORD_BOUNDARY);
var O = w.WORD_BOUNDARY.source;
v(w.CSS_IDENTIFIER_START), w.CSS_IDENTIFIER_START.source, v(w.CSS_IDENTIFIER_CONT), w.CSS_IDENTIFIER_CONT.source, v(w.CSS_IDENTIFIER_CONT_NO_DASH), w.CSS_IDENTIFIER_CONT_NO_DASH.source, v(w.CSS_IDENTIFIER_START_WITH_DASH), w.CSS_IDENTIFIER_START_WITH_DASH.source, v(w.CSS_IDENTIFIER), w.CSS_IDENTIFIER.source, v(w.CSS_NAME), w.CSS_NAME.source, v(w.CSS_NUMBER), w.CSS_NUMBER.source, v(w.CSS_PERCENTAGE), w.CSS_PERCENTAGE.source, v(w.CSS_DIMENSION), w.CSS_DIMENSION.source, v(w.CSS_HASH_COLOR), w.CSS_HASH_COLOR.source, v(w.CSS_FUNCTION);
var he = w.CSS_FUNCTION.source;
v(w.CSS_KEYWORD);
var ge = w.CSS_KEYWORD.source;
v(w.CSS_UNICODE_RANGE), w.CSS_UNICODE_RANGE.source, v(w.CSS_PROPERTY_NAME), w.CSS_PROPERTY_NAME.source;
var _e = v(w.PSEUDO_SELECTOR_FUNCTIONAL);
w.PSEUDO_SELECTOR_FUNCTIONAL.source, v(w.HTML_ELEMENT_NAME), w.HTML_ELEMENT_NAME.source, v(w.LESS_THAN), w.LESS_THAN.source, w.LESS_THAN_CHAR.source, v(w.GREATER_THAN), w.GREATER_THAN.source;
var ve = w.GREATER_THAN_CHAR.source;
v(w.RECORD_REFERENCE_NAME);
var ye = w.RECORD_REFERENCE_NAME.source;
v(w.CSSDOC_QUALIFIED_REFERENCE);
var be = w.CSSDOC_QUALIFIED_REFERENCE.source;
v(w.CSSDOC_STRUCTURE_SLOT);
var xe = w.CSSDOC_STRUCTURE_SLOT.source;
v(w.COMMENT_START);
var Se = w.COMMENT_START.source;
v(w.COMMENT_LINE_MARKER);
var Ce = w.COMMENT_LINE_MARKER.source, we = v(w.CSS_CLASS_REFERENCE);
w.CSS_CLASS_REFERENCE.source;
var Te = v(w.CSSDOC_CUSTOM_STATE_SELECTOR);
w.CSSDOC_CUSTOM_STATE_SELECTOR.source;
var Ee = v(w.CSSDOC_SHADOW_PART_SELECTOR);
w.CSSDOC_SHADOW_PART_SELECTOR.source;
var De = v(w.CSSDOC_SCANNED_PSEUDO_SELECTOR);
w.CSSDOC_SCANNED_PSEUDO_SELECTOR.source, v(w.CSSDOC_TYPED_STRUCTURE_REFERENCE);
var Oe = w.CSSDOC_TYPED_STRUCTURE_REFERENCE.source;
v(w.CSSDOC_SHORTHAND_STRUCTURE_REFERENCE);
var ke = w.CSSDOC_SHORTHAND_STRUCTURE_REFERENCE.source;
v(w.CSSDOC_BASE_CLASS_NAME);
var Ae = w.CSSDOC_BASE_CLASS_NAME.source, je = v(w.CSSDOC_BASE_CLASS_REFERENCE);
w.CSSDOC_BASE_CLASS_REFERENCE.source, v(w.CSSDOC_ELEMENT_TAG);
var Me = w.CSSDOC_ELEMENT_TAG.source, Ne = v(w.CSS_CLASS_ATTRIBUTE_SELECTOR), Pe = w.CSS_CLASS_ATTRIBUTE_SELECTOR.source;
v(w.CSSDOC_ATTRIBUTE_SELECTOR);
var Fe = w.CSSDOC_ATTRIBUTE_SELECTOR.source;
v(w.CSSDOC_SELECTOR_TOKEN);
var Ie = w.CSSDOC_SELECTOR_TOKEN.source;
v(w.CSSDOC_CUSTOM_PROPERTY_TAG_NAME);
var Le = w.CSSDOC_CUSTOM_PROPERTY_TAG_NAME.source;
v(w.CSSDOC_BLOCK_TAG_NAME);
var Re = w.CSSDOC_BLOCK_TAG_NAME.source;
v(w.CSSDOC_EXAMPLE_LABEL);
var ze = w.CSSDOC_EXAMPLE_LABEL.source;
v(w.CSSDOC_DESCRIPTION_SEPARATOR);
var Be = w.CSSDOC_DESCRIPTION_SEPARATOR.source;
v(w.CSSDOC_MODIFIER_ANNOTATION_PREFIX);
var Ve = w.CSSDOC_MODIFIER_ANNOTATION_PREFIX.source;
v(w.CSSDOC_MODIFIER_REFERENCE);
var He = w.CSSDOC_MODIFIER_REFERENCE.source;
v(w.CSSDOC_TAG_NAME), w.CSSDOC_TAG_NAME.source, v(w.CSSDOC_SELECTOR), w.CSSDOC_SELECTOR.source, v(w.CSSDOC_MODIFIER_NAME), w.CSSDOC_MODIFIER_NAME.source, v(w.CSSDOC_MODIFIER_ATTRIBUTE), w.CSSDOC_MODIFIER_ATTRIBUTE.source, v(w.CSSDOC_PSEUDO_SELECTOR), w.CSSDOC_PSEUDO_SELECTOR.source, v(w.CSSDOC_CARDINALITY);
var Ue = w.CSSDOC_CARDINALITY.source;
v(w.CSSDOC_COMPONENT_REF), w.CSSDOC_COMPONENT_REF.source, v(w.CSSDOC_PART_NAME), w.CSSDOC_PART_NAME.source, v(w.CSSDOC_CSSPROP_NAME), w.CSSDOC_CSSPROP_NAME.source, v(w.CSSDOC_CSSSTATE_NAME), w.CSSDOC_CSSSTATE_NAME.source, v(w.CSSDOC_VARIANT_NAME), w.CSSDOC_VARIANT_NAME.source, v(w.CSSDOC_SLOT_NAME), w.CSSDOC_SLOT_NAME.source, v(w.CSSDOC_EXAMPLE_LANG), w.CSSDOC_EXAMPLE_LANG.source;
var We = w.EQUALS_CHAR.source;
v(w.COLON);
var k = w.COLON.source, Ge = w.COLON_CHAR.source;
v(w.DOT);
var A = w.DOT.source, j = w.DOT_CHAR.source;
v(w.POUND), w.POUND.source;
var Ke = w.POUND_CHAR.source, qe = w.AT_CHAR.source;
v(w.AT);
var M = w.AT.source, Je = w.PIPE_CHAR.source;
v(w.PIPE), w.PIPE.source, v(w.PAREN_OPEN);
var Ye = w.PAREN_OPEN.source, Xe = w.PAREN_OPEN_CHAR.source;
v(w.PAREN_CLOSE);
var Ze = w.PAREN_CLOSE.source, Qe = w.PAREN_CLOSE_CHAR.source;
v(w.BRACE_OPEN);
var $e = w.BRACE_OPEN.source, et = w.BRACE_OPEN_CHAR.source;
v(w.BRACE_CLOSE);
var tt = w.BRACE_CLOSE.source, nt = w.BRACE_CLOSE_CHAR.source;
v(w.BRACKET_OPEN);
var rt = w.BRACKET_OPEN.source, it = w.BRACKET_OPEN_CHAR.source;
v(w.BRACKET_CLOSE);
var at = w.BRACKET_CLOSE.source, ot = w.BRACKET_CLOSE_CHAR.source;
v(w.QUOTE_SINGLE), w.QUOTE_SINGLE.source;
var st = w.QUOTE_SINGLE_CHAR.source;
v(w.QUOTE_DOUBLE), w.QUOTE_DOUBLE.source;
var ct = w.QUOTE_DOUBLE_CHAR.source;
v(w.TOKEN_WHITESPACE), w.TOKEN_WHITESPACE.source, v(w.TOKEN_IDENTIFIER), w.TOKEN_IDENTIFIER.source, v(w.TOKEN_QUALIFIED_IDENTIFIER), w.TOKEN_QUALIFIED_IDENTIFIER.source, v(w.TOKEN_QUALIFIED_IDENTIFIER_OPTIONAL), w.TOKEN_QUALIFIED_IDENTIFIER_OPTIONAL.source, v(w.TOKEN_MODIFIER_NAME), w.TOKEN_MODIFIER_NAME.source, v(w.TOKEN_MODIFIER_NAME_OPTIONAL), w.TOKEN_MODIFIER_NAME_OPTIONAL.source, v(w.TOKEN_CLASS_SELECTOR), w.TOKEN_CLASS_SELECTOR.source, v(w.TOKEN_CLASS_SELECTOR_REQUIRED_DOT), w.TOKEN_CLASS_SELECTOR_REQUIRED_DOT.source, v(w.TOKEN_CLASS_SELECTOR_OPTIONAL), w.TOKEN_CLASS_SELECTOR_OPTIONAL.source, v(w.TOKEN_CUSTOM_PROPERTY);
var lt = w.TOKEN_CUSTOM_PROPERTY.source;
v(w.TOKEN_CUSTOM_PROPERTY_OPTIONAL), w.TOKEN_CUSTOM_PROPERTY_OPTIONAL.source, v(w.TOKEN_REF_NUMBER), w.TOKEN_REF_NUMBER.source, v(w.TOKEN_REF_NUMBER_OPTIONAL), w.TOKEN_REF_NUMBER_OPTIONAL.source, v(w.TOKEN_PSEUDO_CLASS), w.TOKEN_PSEUDO_CLASS.source, v(w.TOKEN_PSEUDO_CLASS_OPTIONAL), w.TOKEN_PSEUDO_CLASS_OPTIONAL.source, v(w.TOKEN_INLINE_CONTENT), w.TOKEN_INLINE_CONTENT.source, v(w.CSSDOC_STRUCTURE_TAG_KEYWORD), w.CSSDOC_STRUCTURE_TAG_KEYWORD.source, v(w.CSSDOC_ANY_TAG_KEYWORD), w.CSSDOC_ANY_TAG_KEYWORD.source, v(w.TAG_NAME_PLACEHOLDER), w.TAG_NAME_PLACEHOLDER.source, v(w.CSSDOC_STRUCTURE_TAG), w.CSSDOC_STRUCTURE_TAG.source, v(w.CSSDOC_DEMO_URL), w.CSSDOC_DEMO_URL.source, v(w.TOKENIZER_INLINE_TAG), w.TOKENIZER_INLINE_TAG.source, v(w.TOKENIZER_RECORD_TAG), w.TOKENIZER_RECORD_TAG.source, v(w.TOKENIZER_MODIFIER_TAG), w.TOKENIZER_MODIFIER_TAG.source, v(w.TOKENIZER_PART_TAG), w.TOKENIZER_PART_TAG.source, v(w.TOKENIZER_PROPERTY_TAG), w.TOKENIZER_PROPERTY_TAG.source, v(w.TOKENIZER_REF_TAG), w.TOKENIZER_REF_TAG.source, v(w.STRUCTURE_RECORD_KIND);
var ut = w.STRUCTURE_RECORD_KIND.source;
v(w.TYPED_STRUCTURE_MEDIA);
var dt = w.TYPED_STRUCTURE_MEDIA.source;
v(w.UNTYPED_STRUCTURE_MEDIA);
var ft = w.UNTYPED_STRUCTURE_MEDIA.source, pt = [
	"checked",
	"disabled",
	"enabled",
	"indeterminate",
	"default",
	"open",
	"placeholder-shown",
	"read-only",
	"read-write",
	"required",
	"optional",
	"valid",
	"invalid",
	"in-range",
	"out-of-range"
], mt = [
	"before",
	"after",
	"marker",
	"placeholder",
	"selection",
	"backdrop",
	"first-line",
	"first-letter",
	"file-selector-button",
	"details-content"
], ht = {
	bem: {
		structure: "suffix",
		separator: se,
		elementSeparator: `${ce}${ce}`,
		propValue: !1
	},
	rscss: {
		structure: "chained",
		separator: E,
		propValue: !0,
		propValueSeparator: E
	},
	bare: {
		structure: "chained",
		separator: "",
		propValue: !1
	}
}, gt = ht.bem;
function _t(e) {
	let t;
	if (t = e === void 0 ? gt : typeof e == "string" ? ht[e] : e, !t) throw Error(`Unknown modifier convention preset: ${JSON.stringify(e)}`);
	return {
		structure: t.structure,
		separator: t.separator,
		...t.elementSeparator === void 0 ? {} : { elementSeparator: t.elementSeparator },
		...t.statePrefixes === void 0 ? {} : { statePrefixes: t.statePrefixes },
		statePseudoClasses: t.statePseudoClasses ?? [...pt],
		pseudoElements: t.pseudoElements ?? [...mt],
		propValue: t.propValue ?? !1,
		propValueSeparator: t.propValueSeparator ?? E
	};
}
var vt = (e) => {
	let t = u.as(String.raw`^([${ct}${st}])([\s\S]*)\1$`, "u");
	return e.trim().replace(t, "$2");
}, yt = u.as(`${rt}([^${at}]*)${at}`, "gu");
function bt(e) {
	return u.as(`(?:${A}${e}|${k}scope|&)((?:${yt.source})+)`, "gu");
}
var xt = class {
	convention;
	separators;
	sepAlt;
	elementSeparators;
	elementSepAlt;
	statePrefixes;
	statePseudoClasses;
	pseudoElements;
	constructor(e) {
		this.convention = e;
		let t = (e) => (Array.isArray(e) ? e : [e]).toSorted((e, t) => t.length - e.length);
		this.separators = t(e.separator), this.sepAlt = `(?:${this.separators.map(b).join("|")})`, this.elementSeparators = e.elementSeparator ? t(e.elementSeparator).filter((e) => e !== "") : [], this.elementSepAlt = this.elementSeparators.length ? `(?:${this.elementSeparators.map(b).join("|")})` : "", this.statePrefixes = (e.statePrefixes ?? []).toSorted((e, t) => t.length - e.length), this.statePseudoClasses = new Set(e.statePseudoClasses ?? []), this.pseudoElements = new Set(e.pseudoElements ?? []);
	}
	isStateClass(e) {
		return this.statePrefixes.some((t) => e.startsWith(t));
	}
	stripPrefix(e) {
		for (let t of this.separators) if (e.startsWith(t)) return e.slice(t.length);
		return e;
	}
	stripToBody(e) {
		for (let t of this.separators) {
			if (t === "") continue;
			let n = e.indexOf(t);
			if (n !== -1) return e.slice(n + t.length);
		}
		return e;
	}
	modifiersIn(e, t) {
		let n = b(t), r = [], i = /* @__PURE__ */ new Set(), a = (e) => {
			i.has(e) || (i.add(e), r.push({
				name: e,
				...this.analyze(e),
				...e.includes("*") ? { pattern: !0 } : {}
			}));
		};
		if (this.convention.structure === "suffix") {
			let t = u.as(`${A}(${n}${this.sepAlt}${T}+)`, "gu");
			for (let n of e.matchAll(t)) a(n[1]);
			for (let t of this.classAttrFamilies(e, n)) a(t);
			return r;
		}
		if (this.convention.structure === "attribute") {
			let t = bt(n);
			for (let n of e.matchAll(t)) for (let e of n[1].matchAll(yt)) {
				let t = this.normalizeAttribute(e[1]);
				t && this.attributeMatches(t) && a(t);
			}
			return r;
		}
		let o = u.as(`${A}(${this.sepAlt}${T}+)`, "gu"), s = u.as(`(?:${A}${n}|${k}scope|&)((?:${o.source})+)`, "gu");
		for (let t of e.matchAll(s)) for (let e of t[1].matchAll(o)) this.isStateClass(e[1]) || a(e[1]);
		for (let t of this.classAttrFamilies(e, n)) a(t);
		return r;
	}
	classAttrFamilies(e, t) {
		let n = [], r = bt(t), i = u.as(Pe, "gu");
		for (let t of e.matchAll(r)) for (let e of t[1].matchAll(i)) {
			let t = (e[2] ?? e[3] ?? e[4] ?? "").trim(), r = this.classAttrFamily(e[1], t);
			r && n.push(r);
		}
		return n;
	}
	classAttrFamily(e, t) {
		let n = this.separators.find((e) => e !== "" && t.startsWith(e));
		if (!(n === void 0 && this.separators.every((e) => e !== "")) && !(t.length <= (n?.length ?? 0)) && e !== de) return e === fe ? `${D}${t}` : e === "" || e === pe ? t : `${t}${D}`;
	}
	elementsIn(e, t) {
		if (this.convention.structure !== "suffix" || this.elementSepAlt === "") return [];
		let n = b(t), r = u.as(`${A}(${n}${this.elementSepAlt}${T}+)`, "gu"), i = /* @__PURE__ */ new Map();
		for (let n of e.matchAll(r)) {
			let { element: e, modifier: r } = this.splitElementModifier(n[1], t), a = i.get(e) ?? [];
			r && !a.some((e) => e.name === r.name) && a.push(r), i.set(e, a);
		}
		return [...i].map(([e, t]) => ({
			name: e,
			modifiers: t
		}));
	}
	splitElementModifier(e, t) {
		let n = this.elementSeparators.find((n) => e.startsWith(t + n));
		if (!n) return { element: e };
		let r = t.length + n.length, i = -1;
		for (let t of this.separators) {
			if (t === "") continue;
			let n = e.indexOf(t, r);
			n !== -1 && (i === -1 || n < i) && (i = n);
		}
		return i === -1 ? { element: e } : {
			element: e.slice(0, i),
			modifier: {
				name: e,
				...this.analyze(e)
			}
		};
	}
	statesIn(e, t) {
		if (this.statePrefixes.length === 0) return [];
		let n = b(t), r = `(?:${this.statePrefixes.map(b).join("|")})`, i = u.as(`(?:${A}${n}|${k}scope|&)((?:${A}${T}+)+)`, "gu"), a = u.as(`${A}(${r}${T}+)`, "gu"), o = /* @__PURE__ */ new Set(), s = [];
		for (let t of e.matchAll(i)) for (let e of t[1].matchAll(a)) o.has(e[1]) || (o.add(e[1]), s.push({ name: e[1] }));
		return s;
	}
	pseudoStatesIn(e) {
		if (this.statePseudoClasses.size === 0) return [];
		let t = u.as(`(?<!${k})${k}(${T}+)`, "gu"), n = /* @__PURE__ */ new Set(), r = [];
		for (let i of e.matchAll(t)) {
			let e = i[1];
			this.statePseudoClasses.has(e) && !n.has(e) && (n.add(e), r.push({ name: e }));
		}
		return r;
	}
	pseudoElementsIn(e) {
		if (this.pseudoElements.size === 0) return [];
		let t = u.as(`${k}${k}(${T}+)`, "gu"), n = /* @__PURE__ */ new Set(), r = [];
		for (let i of e.matchAll(t)) {
			let e = i[1];
			this.pseudoElements.has(e) && !n.has(e) && (n.add(e), r.push({ name: e }));
		}
		return r;
	}
	analyze(e) {
		if (e.includes(D)) {
			let t = u.as(ue, "gu"), n = u.as(`${E}+$`, "u"), r = this.convention.structure === "suffix" ? this.stripToBody(e) : this.stripPrefix(e);
			return { prop: r.replace(t, "").replace(n, "") || r };
		}
		if (this.convention.structure === "attribute") {
			let t = this.normalizeAttribute(e), n = t.indexOf("="), r = n === -1 ? t : t.slice(0, n);
			return {
				prop: this.stripPrefix(r),
				value: n === -1 ? void 0 : vt(t.slice(n + 1))
			};
		}
		let t = this.convention.structure === "suffix" ? this.stripToBody(e) : this.stripPrefix(e);
		if (!this.convention.propValue) return { prop: t };
		let n = this.convention.propValueSeparator ?? E, r = t.indexOf(n);
		return r === -1 ? { prop: t } : {
			prop: t.slice(0, r),
			value: t.slice(r + n.length)
		};
	}
	selectorFor(e) {
		return this.convention.structure === "attribute" ? `${it}${e}${ot}` : `${j}${e}`;
	}
	matchesModifier(e, t) {
		return e === t ? !0 : e.includes(D) ? u.as(`^${e.split(D).map(b).join(`${T}*`)}$`, "u").test(t) : !1;
	}
	normalizeMember(e) {
		if (this.convention.structure === "attribute") {
			let t = u.as(`^${rt}`, "u"), n = u.as(`${at}$`, "u"), r = e.replace(t, "").replace(n, "");
			return this.normalizeAttribute(r);
		}
		let t = u.as(`^${A}`, "u");
		return e.replace(t, "");
	}
	looksLikeUsage(e, t) {
		if (this.convention.structure === "attribute") return this.attributeMatches(this.normalizeMember(e));
		let n = this.normalizeMember(e);
		return this.isStateClass(n) ? !1 : this.convention.structure === "suffix" ? t ? this.separators.some((e) => n.startsWith(`${t}${e}`)) : this.separators.some((e) => e !== "" && n.includes(e)) : t && n === t ? !1 : this.separators.some((e) => n.startsWith(e));
	}
	usageKind(e, t) {
		if (this.convention.structure === "attribute") return this.looksLikeUsage(e, t) ? "modifier" : void 0;
		let n = this.normalizeMember(e);
		return this.isStateClass(n) ? "state" : t && this.convention.structure === "suffix" && this.elementSeparators.some((e) => n.startsWith(`${t}${e}`)) ? "element" : this.looksLikeUsage(e, t) ? "modifier" : void 0;
	}
	normalizeAttribute(e) {
		let t = e.trim(), n = t.indexOf(We);
		return n === -1 ? t : `${t.slice(0, n + 1)}${ct}${vt(t.slice(n + 1))}${ct}`;
	}
	attributeMatches(e) {
		let t = u.as(`(?:${[
			pe,
			Je,
			de,
			fe,
			D
		].map(b).join("|")})$`, "u"), n = e.indexOf(We), r = (n === -1 ? e : e.slice(0, n)).replace(t, "");
		return r.length > 0 && this.separators.some((e) => r.startsWith(e));
	}
}, St = u.as(String.raw`^${M}?${ie}(?:${ae}|-)*$`, "u"), Ct = u.as(String.raw`^${M}`, "u"), wt = class {
	tagName;
	tagNameWithoutAt;
	syntaxKind;
	allowMultiple;
	recordKind;
	aliasFor;
	description;
	constructor(e) {
		let t = e.tagName.trim();
		if (!St.test(t)) throw Error(`Invalid CSS-doc tag name: ${JSON.stringify(e.tagName)}`);
		this.tagNameWithoutAt = t.replace(Ct, ""), this.tagName = `${qe}${this.tagNameWithoutAt}`, this.syntaxKind = e.syntaxKind, this.allowMultiple = e.allowMultiple ?? !1, this.recordKind = e.recordKind, this.aliasFor = e.aliasFor, this.description = e.description;
	}
	get canonicalName() {
		return this.aliasFor ?? this.tagNameWithoutAt;
	}
};
function Tt(e) {
	return new wt(e);
}
var Et = class e {
	_tagDefinitions = [];
	_byName = /* @__PURE__ */ new Map();
	_supported = /* @__PURE__ */ new Set();
	_modifierConvention = gt;
	_inlineComments = "append";
	_globalPrecedence = "base";
	constructor() {
		this.addTagDefinitions(e.standardTags(), !0);
	}
	get modifierConvention() {
		return this._modifierConvention;
	}
	setModifierConvention(e) {
		this._modifierConvention = _t(e);
	}
	get inlineComments() {
		return this._inlineComments;
	}
	setInlineComments(e) {
		this._inlineComments = e;
	}
	get globalPrecedence() {
		return this._globalPrecedence;
	}
	setGlobalPrecedence(e) {
		this._globalPrecedence = e;
	}
	get tagDefinitions() {
		return this._tagDefinitions;
	}
	get supportedTagDefinitions() {
		return this._tagDefinitions.filter((e) => this._supported.has(e));
	}
	addTagDefinition(e, t = !0) {
		let n = this._byName.get(e.tagNameWithoutAt);
		n && (this._tagDefinitions.splice(this._tagDefinitions.indexOf(n), 1), this._supported.delete(n)), this._tagDefinitions.push(e), this._byName.set(e.tagNameWithoutAt, e), t && this._supported.add(e);
	}
	addTagDefinitions(e, t = !0) {
		for (let n of e) this.addTagDefinition(n, t);
	}
	tryGetTagDefinition(e) {
		return this._byName.get(e.replace(Ct, ""));
	}
	isTagSupported(e) {
		return this._supported.has(e);
	}
	setSupportForTag(e, t) {
		t ? this._supported.add(e) : this._supported.delete(e);
	}
	setSupportForTags(e, t) {
		for (let n of e) this.setSupportForTag(n, t);
	}
	setNoStandardTags() {
		this.setSupportForTags(e.standardTagNames.map((e) => this._byName.get(e)), !1);
	}
	static standardTagNames = f;
	static standardTags() {
		return d.map((e) => Tt({
			tagName: e.name,
			syntaxKind: e.kind,
			...e.recordKind ? { recordKind: e.recordKind } : {},
			...e.aliasFor ? { aliasFor: e.aliasFor } : {},
			...e.allowMultiple ? { allowMultiple: !0 } : {},
			...e.description ? { description: e.description } : {}
		}));
	}
}, Dt = u.as(String.raw`${k}${Ue}\s*$`, "u"), Ot = u.as(String.raw`^(?<base>[\s\S]*?)${k}${Ue}(?:\s+(?<private>private))?\s*$`, "u"), kt = u.as(`^max-(${oe}+)$`, "u"), At = u.as(`^one-or-more-max-(${oe}+)$`, "u");
function jt(e) {
	if (e.oomMax) return `one-or-more-max-${e.oomMax}`;
	if (e.max) return `max-${e.max}`;
	if (e.kw && Object.hasOwn(C, e.kw)) return C[e.kw];
}
function Mt(e) {
	let t = e.trim(), n = t.match(Ot);
	if (!n?.groups || !n.groups.base) return { params: t };
	let r = jt(n.groups);
	if (!r) return { params: t };
	let i = n.groups.private ? " private" : "";
	return {
		params: `${n.groups.base.trim()}${i}`.trim(),
		cardinality: r
	};
}
function Nt(e) {
	switch (e) {
		case "optional": return "0..1";
		case "many": return "0..n";
		case "one-or-more": return "1..n";
		default: {
			let t = e.match(kt);
			if (t) return `0..${t[1]}`;
			let n = e.match(At);
			return n ? `1..${n[1]}` : e;
		}
	}
}
function Pt(e) {
	return e === "optional";
}
var Ft = [
	"alpha",
	"beta",
	"experimental",
	"stable"
];
function It(e) {
	return Ft.includes(e);
}
var Lt = {
	component: "component",
	name: "component",
	utility: "utility",
	rule: "component",
	declaration: "declaration",
	layout: "layout"
};
function Rt(e) {
	if (e.startsWith(j) || e.startsWith(Ke)) return e.slice(1);
	if (e.startsWith(":host")) return "host";
	let t = u.as("^\\[([^=\\s~^$*|[\\]]+)", "u"), n = e.match(t)?.[1];
	if (n) return n;
	let r = u.as("^\\W+", "u");
	return e.replace(r, "") || e;
}
function zt(e) {
	return e.startsWith(j) || e.startsWith(Ke) ? e.slice(1) : e.startsWith(":host") ? "host" : e.startsWith(it) && e.endsWith(ot) ? e.slice(1, -1) : e;
}
function Bt(e) {
	let t = u.as(String.raw`^(\S+)\s+${Be}\s+([\s\S]*)$`, "u"), n = e.match(t);
	return n ? {
		head: n[1],
		description: qt(n[2])
	} : { head: e.trim() || e };
}
function Vt(e) {
	let t = u.as(String.raw`^([\s\S]*?)\s+${Be}\s+([\s\S]*)$`, "u"), n = e.match(t);
	return n ? {
		query: n[1].trim(),
		description: qt(n[2])
	} : { query: e.trim() };
}
function Ht(e) {
	let t = u.as(`^${Se}${ue}?`), n = u.as(`${ue}${le}$`), r = u.as(String.raw`^\s*${Ce}\s?`);
	return e.replace(t, "").replace(n, "").split("\n").map((e) => e.replace(r, "")).join("\n").trim();
}
function Ut(e) {
	let t = (e) => {
		let t = u.as(`^${A}`, "u"), n = u.as(`^${rt}`, "u"), r = u.as(`${at}$`, "u");
		return e?.replace(t, "").replace(n, "").replace(r, "");
	}, n = (e, n) => {
		let r = e.trim(), i = u.as(String.raw`${$e}${M}link\s+(${He})\s*${tt}`, "u"), a = r.match(i);
		if (a) {
			let e = t(a[1]), n = u.as(String.raw`${$e}${M}link\s+[^${nt}]*${tt}`, "u");
			return {
				canonical: e,
				note: r.replace(n, "").trim() || void 0
			};
		}
		if (n) {
			let e = u.as(`^(${He})(.*)$`, "u"), n = r.match(e);
			if (n) return {
				canonical: t(n[1]),
				note: n[2].trim() || void 0
			};
		}
		return { note: r || void 0 };
	}, r = u.as(String.raw`^${Ve}${M}deprecated${O}\s*([\s\S]*)$`, "u"), i = e?.match(r);
	if (i) {
		let e = n(i[1], !1);
		return !e.note && !e.canonical ? { deprecatedFlag: !0 } : {
			deprecated: e.note,
			deprecatedCanonical: e.canonical
		};
	}
	let a = u.as(String.raw`^${Ve}${M}alias${O}\s*([\s\S]*)$`, "u"), o = e?.match(a);
	if (o) {
		let e = n(o[1], !0);
		return {
			alias: e.note,
			aliasCanonical: e.canonical
		};
	}
	let s = u.as(String.raw`^${M}interaction${O}\s*([\s\S]*)$`, "u"), c = e?.match(s);
	if (c) return {
		description: c[1].trim() || void 0,
		interaction: !0
	};
	let l = u.as(String.raw`^${M}global${O}\s*([\s\S]*)$`, "u"), d = e?.match(l);
	if (d) return {
		description: d[1].trim() || void 0,
		global: !0
	};
	let f = u.as(String.raw`^${M}affects${O}\s*([\s\S]*)$`, "u"), p = e?.match(f);
	if (p) {
		let e = p[1].trim(), t = u.as(String.raw`^([\w-]+)${A}([\w-]+)\s*(?:${Be}\s*([\s\S]*))?$`, "u"), n = e.match(t);
		return n ? { affects: [{
			component: n[1],
			target: n[2],
			description: n[3]?.trim() || void 0
		}] } : { description: e || void 0 };
	}
	return { description: e ?? "" };
}
function Wt(e, t = new Et(), n) {
	let r = Ht(e), i = {
		modifiers: /* @__PURE__ */ new Map(),
		modifierSelectors: /* @__PURE__ */ new Map(),
		parts: /* @__PURE__ */ new Map(),
		partSelectors: /* @__PURE__ */ new Map(),
		tokens: /* @__PURE__ */ new Map(),
		cssParts: /* @__PURE__ */ new Map(),
		pseudoElements: /* @__PURE__ */ new Map(),
		wrappers: /* @__PURE__ */ new Map(),
		wrapperSelectors: /* @__PURE__ */ new Map(),
		todos: [],
		cssProperties: [],
		cssStates: /* @__PURE__ */ new Map(),
		slots: /* @__PURE__ */ new Map(),
		elements: /* @__PURE__ */ new Map(),
		functions: /* @__PURE__ */ new Map(),
		animations: /* @__PURE__ */ new Map(),
		layers: /* @__PURE__ */ new Map(),
		conditions: [],
		examples: [],
		see: [],
		annotations: /* @__PURE__ */ new Map(),
		refs: [],
		decorators: {
			preventExtensions: !1,
			sealed: !1,
			frozen: !1,
			isReadonly: !1
		},
		compat: [],
		related: [],
		memberEntries: [],
		customBlocks: /* @__PURE__ */ new Map()
	}, a = [], o = u.as(String.raw`^\s*${M}(${Re})`, "u"), s = u.as(String.raw`^\s+${M}`, "u"), c = !1;
	for (let e of r.split("\n")) {
		let n = e.match(o);
		if (n) {
			if (t.tryGetTagDefinition(n[1]) !== void 0) {
				if (c && n[1] !== "structure" && s.test(e)) {
					a.length && (a[a.length - 1] += `\n${e}`);
					continue;
				}
				a.push(e.trim()), c = n[1] === "structure";
			} else c ? a.length && (a[a.length - 1] += `\n${e}`) : a.push(e.trim());
		} else a.length && (a[a.length - 1] += `\n${e}`);
	}
	let l = u.as(String.raw`^${M}(${Re})${me}*([\s\S]*)$`, "u");
	for (let e of a) {
		let r = e.match(l);
		if (!r) continue;
		let a = r[1], o = r[2].trim(), s = t.tryGetTagDefinition(a);
		if (s && t.isTagSupported(s)) {
			if (s.syntaxKind === "record") {
				let e = u.as(String.raw`\s`, "u");
				i.component = o.split(e)[0], i.kind = s.recordKind;
			} else if (s.syntaxKind === "modifier") {
				let e = s.canonicalName;
				e === "internal" || e === "public" ? i.visibility = e : It(e) && (i.releaseStage = e);
			} else if (s.syntaxKind !== "inline") {
				if (s.canonicalName === "example") {
					let e = u.as(String.raw`^labels=${rt}(${ze}(?:${me}*,${me}*${ze})*)${at}(?:\n|$)`, "u").exec(r[2]);
					e && ((i.exampleLabels ??= {})[i.examples.length] = [...new Set(e[1].split(",").map((e) => e.trim()))]);
					let t = u.as("\\\\`", "gu");
					i.examples.push((e ? r[2].slice(e[0].length).trim() : o).replace(t, "`"));
				} else Gt(i, s.canonicalName, s.tagNameWithoutAt, o, n);
			}
		}
	}
	if (!i.memberOf && i.component?.includes(".")) {
		let e = i.component.lastIndexOf(".");
		i.memberOf = {
			component: i.component.slice(0, e),
			private: !1
		};
	}
	return i;
}
function Gt(e, t, n, r, i) {
	switch (t) {
		case "selector": {
			let t = u.as(`^(${Ie})`, "u");
			e.className = r.match(t)?.[1] ?? "", e.fullSelector = r.trim();
			break;
		}
		case "summary": {
			let t = u.as(String.raw`\s+`, "gu");
			e.summary = r.replace(t, " ").trim();
			break;
		}
		case "stage":
			It(r) && (e.releaseStage = r);
			break;
		case "visibility":
			(r === "internal" || r === "public") && (e.visibility = r);
			break;
		case "remarks":
			e.remarks = qt(r);
			break;
		case "privateRemarks":
			e.privateRemarks = qt(r);
			break;
		case "todo": {
			let t = r.trim();
			t && e.todos.push(t);
			break;
		}
		case "since":
			e.since = r.trim();
			break;
		case "group":
			e.group = r.trim();
			break;
		case "a11y":
			e.accessibility = r.trim();
			break;
		case "structure": {
			let { description: t, css: n } = Xt(r), a = on(n, i, e.component);
			e.structure = a ? a[0]?.nodes ?? [] : an(n, i, e.component), a && (e.structureVariants = a), t && (e.structureDescription = t);
			break;
		}
		case "modifier": {
			let { name: t, selector: n, description: i } = Yt(r);
			e.modifiers.set(t, Ut(i));
			let a = u.as(`^[${j}${Ke}${rt}${Ge}${le}]`, "u");
			n !== `${j}${t}` && a.test(n) && e.modifierSelectors.set(t, n);
			break;
		}
		case "part": {
			let { name: t, selector: n, description: i } = Jt(r);
			e.parts.set(t, i ?? ""), n !== `${j}${t}` && e.partSelectors.set(t, n);
			break;
		}
		case "tokens": {
			let { head: t, description: n } = Bt(r);
			e.tokens.set(t, n ?? "");
			break;
		}
		case "csspart": {
			let { head: t, description: n } = Bt(r), i = u.as(`^${A}`, "u");
			e.cssParts.set(t.replace(i, ""), n ?? "");
			break;
		}
		case "pseudo": {
			let { head: t, description: n } = Bt(r), i = u.as(`^${k}{2}`, "u");
			e.pseudoElements.set(t.replace(i, ""), n ?? "");
			break;
		}
		case "wrapper": {
			let { name: t, selector: n, description: i } = Jt(r);
			e.wrappers.set(t, i ?? ""), n !== `${j}${t}` && e.wrapperSelectors.set(t, n);
			break;
		}
		case "cssproperty": {
			let t = u.as(String.raw`^(${Le})\s*(<[^>]+>)?\s*(?:${Be}\s*([\s\S]*))?$`, "u"), n = r.match(t);
			n && e.cssProperties.push({
				name: n[1],
				syntax: n[2],
				description: n[3] ? qt(n[3]) : void 0
			});
			break;
		}
		case "defaultValue": {
			let t = e.cssProperties.at(-1);
			t && (t.defaultValue = r.trim());
			break;
		}
		case "cssstate": {
			if (r.startsWith(it)) {
				let t = u.as(`^(${Fe})`, "u"), n = r.match(t)?.[1] ?? r, i = u.as(String.raw`^${Be}\s+([\s\S]*)$`, "u"), a = r.slice(n.length).trim().match(i);
				e.cssStates.set(n, a ? qt(a[1]) : "");
				break;
			}
			let { head: t, description: n } = Bt(r);
			e.cssStates.set(t, n ?? "");
			break;
		}
		case "slot": {
			let { head: t, description: n } = Bt(r), i = u.as(`^${A}`, "u");
			e.slots.set(t.replace(i, ""), n ?? "");
			break;
		}
		case "element": {
			let t = u.as(String.raw`^(${T}+)\s*${k}\s*([\s\S]+)$`, "u"), n = r.match(t), i = n ? n[1] : "", a = (n ? n[2] : r).trim();
			if (!a) break;
			let o = e.elements.get(i) ?? [];
			o.push(a), e.elements.set(i, o);
			break;
		}
		case "function": {
			let t = u.as(`^(${Le})`, "u"), n = r.match(t), { description: i } = Bt(r);
			n && e.functions.set(n[1], i ?? "");
			break;
		}
		case "keyframes": {
			let { head: t, description: n } = Bt(r);
			e.animations.set(t, n ?? "");
			break;
		}
		case "layer": {
			let { head: t, description: n } = Bt(r);
			e.layers.set(t, n ?? "");
			break;
		}
		case "container":
		case "supports":
		case "media": {
			let { query: n, description: i } = Vt(r);
			e.conditions.push({
				type: t,
				query: n,
				description: i
			});
			break;
		}
		case "deprecated":
			e.deprecated = r;
			break;
		case "demo": {
			let t = u.as(String.raw`\s`, "u");
			e.demo = r.split(t)[0];
			break;
		}
		case "see":
			e.see.push(r);
			break;
		case "usage":
			e.usage = r.trim();
			break;
		case "annotations":
			for (let t of Zt(r)) e.annotations.set(t.ref, t.text);
			break;
		case "ref": {
			let t = Qt(r);
			t !== void 0 && (e.refs.push(t.ref), t.text && !e.annotations.has(t.ref) && e.annotations.set(t.ref, t.text));
			break;
		}
		case "readonly":
			e.decorators.isReadonly = !0;
			break;
		case "global":
			e.global = !0;
			break;
		case "preventExtensions":
			e.decorators.preventExtensions = !0;
			break;
		case "sealed":
			e.decorators.sealed = !0;
			break;
		case "frozen":
			e.decorators.frozen = !0;
			break;
		case "compat":
			e.compat.push(r.trim());
			break;
		case "related": {
			let { head: t, description: n } = Bt(r), i = u.as(`^${A}`, "u");
			e.related.push({
				name: t.replace(i, ""),
				description: n
			});
			break;
		}
		case "members":
			e.members = r.split(",").map((e) => e.trim()).filter(Boolean);
			break;
		case "memberOf":
		case "member": {
			let n = u.as(String.raw`^(${T}+)(?:\s+(private))?\s*$`, "u"), i = r.match(n);
			i && (t === "memberOf" ? e.memberOf = {
				component: i[1],
				private: !!i[2]
			} : e.memberEntries.push({
				name: i[1],
				private: !!i[2]
			}));
			break;
		}
		default: {
			let t = e.customBlocks.get(n) ?? [];
			t.push(r), e.customBlocks.set(n, t);
			break;
		}
	}
}
function Kt(e, t) {
	let n = t ? t.supportedTagDefinitions.filter((e) => e.syntaxKind === "record").map((e) => e.tagNameWithoutAt) : Object.keys(Lt);
	if (n.length === 0) return;
	let r = u.as(String.raw`${M}(?:${n.join("|")})\s+(\S+)`, "u");
	return e.match(r)?.[1];
}
function qt(e) {
	let t = e.split("\n").map((e) => e.trim()), n = u.as(String.raw`^[>${ue}+${E}]\s|${oe}+${A}\s|^${Ke}{1,6}\s`);
	if (!t.some((e) => n.exec(e) !== null)) return t.filter((e) => e !== "").join(" ");
	let r = [], i = "";
	for (let e of t) e === "" ? (i &&= (r.push(i), ""), r.push("")) : n.exec(e) === null ? i = i ? `${i} ${e}` : e : (i && r.push(i), i = "", r.push(e));
	return i && r.push(i), r.join("\n").trim();
}
function Jt(e) {
	let t = u.as(String.raw`^([\s\S]*?)\s+${Be}\s+([\s\S]*)$`, "u"), n = e.match(t), r = (n ? n[1] : e).trim(), i = n?.[2], a = i ? qt(i) : void 0, o = u.as(String.raw`^([\s\S]+)\s+(${T}+)$`, "u"), s = u.as(String.raw`[${">~+"}]\s*$`, "u"), c = r.match(o);
	if (c && s.exec(c[1]) === null) return {
		selector: c[1].trim(),
		name: c[2],
		description: a
	};
	let l = u.as(String.raw`([^\s${">~+"}]+)\s*$`, "u");
	return {
		selector: r,
		name: Rt(r.match(l)?.[1] ?? r),
		description: a
	};
}
function Yt(e) {
	let t = u.as(`^(${Ie})`, "u"), n = e.match(t)?.[1] ?? "", r = e.slice(n.length).trim(), i = u.as(String.raw`^([\w-]+)\s+${Be}\s+([\s\S]*)$`, "u"), a = r.match(i);
	if (a) return {
		selector: n,
		name: a[1],
		description: qt(a[2])
	};
	let o = u.as(String.raw`^${Be}\s+([\s\S]*)$`, "u"), s = r.match(o);
	return {
		selector: n,
		name: zt(n),
		description: s ? qt(s[1]) : void 0
	};
}
function Xt(e) {
	let t = e.split("\n"), n = t.findIndex((e) => e.includes(et));
	if (n <= 0) return { css: e };
	let r = t.slice(0, n);
	if (u.as(String.raw`^\s*[${A}${Ke}${Ge}${rt}${ue}&>+~]`, "u").test(r[0])) return { css: e };
	let i = r.join("\n").trim();
	return i ? {
		description: i,
		css: t.slice(n).join("\n")
	} : { css: e };
}
function Zt(e) {
	let t = [], n = u.as(String.raw`^(${oe}+)${A}\s*([\s\S]*)$`, "u"), r;
	for (let i of e.split("\n")) {
		let e = i.trim();
		if (!e) continue;
		let a = e.match(n);
		a ? (r && t.push(r), r = {
			ref: Number.parseInt(a[1], 10),
			text: a[2].trim()
		}) : r && (r.text = r.text ? `${r.text}\n${e}` : e);
	}
	return r && t.push(r), t;
}
function Qt(e) {
	let t = u.as(String.raw`^(${oe}+)${A}?\s*(.*)$`, "u"), n = e.match(t);
	if (!n) return;
	let r = n[2].trim() || void 0;
	return {
		ref: Number.parseInt(n[1], 10),
		text: r
	};
}
var $t = /* @__PURE__ */ new Set([
	"component",
	"name",
	"utility",
	"rule",
	"declaration",
	"layout"
]);
function en(e, t) {
	let n = u.as(`^${ye}(?:${A}${T}+)*$`, "u"), r = u.as(String.raw`^${k}\s*(${T}+)$`, "u"), i = u.as(`^(${be})(?:${k}(${T}+))?$`, "u"), a = u.as(String.raw`^${Ye}\s*(${Le})\s*${Ze}$`, "u"), o = u.as(String.raw`^(${be})\s+${Ye}\s*(${Le})\s*${Ze}$`, "u");
	if (e === "member") return;
	let s = Mt(t);
	if (e.includes(":")) {
		if (s.params.trim()) return;
		let [t, r] = e.split(":", 2);
		return !n.test(t) || !r || !n.test(r) ? void 0 : {
			selector: `@${t}:${r}`,
			cardinality: s.cardinality
		};
	}
	if (!n.test(e)) return;
	let c = s.params;
	if ($t.has(e)) {
		let t = c.match(o);
		if (t) return {
			selector: `@${e} ${t[1]} (${t[2]})`,
			cardinality: s.cardinality
		};
		let n = c.match(i);
		return n ? {
			selector: `@${e} ${n[1]}${n[2] ? `:${n[2]}` : ""}`,
			cardinality: s.cardinality
		} : void 0;
	}
	if (!c) return {
		selector: `@${e}`,
		cardinality: s.cardinality
	};
	let l = c.match(a);
	if (l) return {
		selector: `@${e} (${l[1]})`,
		cardinality: s.cardinality
	};
	let d = c.match(r);
	if (d) return {
		selector: `@${e}:${d[1]}`,
		cardinality: s.cardinality
	};
}
function tn(e, t) {
	if (!t) return;
	let n = u.as(String.raw`^(${T}+)(?:${k}(${T}+))?(?:\s+(private))?$`, "u"), r = Mt(e), i = r.params.trim().match(n);
	if (!i) return;
	let a = i[1], o = i[2], s = !!i[3];
	return {
		selector: `@component ${t}.${a}${o ? `:${o}` : ""}${s ? " private" : ""}`,
		cardinality: r.cardinality
	};
}
function nn(e) {
	if (!e.startsWith(qe)) return;
	let t = u.as(String.raw`^(${ut})\s+(${be})(?:${k}${T}+)?(?:\s+private)?$`, "u"), n = u.as(String.raw`^(${be})(?:${k}${T}+)?(?:\s+private)?$`, "u"), r = e.slice(1).trim(), i = r.match(t);
	if (i) return i[2];
	let a = r.match(n);
	if (a && !$t.has(a[1])) return a[1];
}
function rn(e, t) {
	let n = u.as(String.raw`${k}is${Ye}\s*([^,${Qe}]+?)\s*${Ze}`, "u"), r = [];
	for (let i = 0; i < e.length; i++) {
		let a = e[i];
		if (a.type === "atrule" && a.name === "variant") {
			let n = [], o = a;
			for (; o.type === "atrule" && o.name === "variant" && (n.push({
				name: o.params.trim() || void 0,
				nodes: rn(o.nodes ?? [], t)
			}), i++, !(i >= e.length));) o = e[i];
			i--, r.push({
				selector: "",
				variants: n,
				children: []
			});
			continue;
		}
		if (a.type === "atrule" && a.name === "scope") {
			r.push({
				selector: "",
				scope: a.params.trim(),
				children: rn(a.nodes ?? [], t)
			});
			continue;
		}
		if (a.type === "atrule" && a.name === "member") {
			let e = tn(a.params, t);
			if (!e) continue;
			let n = nn(e.selector) ?? t;
			r.push({
				selector: e.selector,
				cardinality: e.cardinality,
				children: rn(a.nodes ?? [], n)
			});
			continue;
		}
		if (a.type === "atrule") {
			let e = en(a.name, a.params);
			if (!e) continue;
			let n = nn(e.selector) ?? t;
			r.push({
				selector: e.selector,
				cardinality: e.cardinality,
				children: rn(a.nodes ?? [], n)
			});
			continue;
		}
		if (a.type !== "rule") continue;
		let o = a.selector.trim(), s = o.match(n), c = s ? o.replace(n, "").trim() : o, l = c.match(Dt), u = {
			selector: l ? c.slice(0, l.index).trim() : c,
			children: rn(a.nodes ?? [], t)
		};
		l?.groups && (u.cardinality = jt(l.groups)), s && (u.colocated = s[1].trim()), r.push(u);
	}
	return r;
}
function an(e, t, n) {
	if (!t) return [];
	try {
		return rn(t(e).nodes, n);
	} catch {
		return [];
	}
}
function on(e, t, n) {
	if (!t) return;
	let r;
	try {
		r = t(e).nodes;
	} catch {
		return;
	}
	if (!r.some((e) => e.type === "atrule" && e.name === "variant")) return;
	let i = [], a = [], o = () => {
		a.length && i.push({ nodes: rn(a, n) }), a = [];
	};
	for (let e of r) e.type === "atrule" && e.name === "variant" ? (o(), i.push({
		name: e.params.trim() || void 0,
		nodes: rn(e.nodes ?? [], n)
	})) : a.push(e);
	return o(), i;
}
function sn(e) {
	return e ? Pt(e) ? "-.->|0..1|" : `-->|${Nt(e)}|` : "-->";
}
var cn = {
	"cssdoc-root": (e, t) => `${e}["${t}"]`,
	"cssdoc-part": (e, t) => `${e}("${t}")`,
	"cssdoc-slot": (e, t) => `${e}[/"${t}"/]`,
	"cssdoc-component": (e, t) => `${e}(["${t}"])`
}, ln = [
	"classDef cssdoc-root fill:#eef2ff,stroke:#6366f1,color:#1e1b4b;",
	"classDef cssdoc-part fill:#f8fafc,stroke:#94a3b8,color:#0f172a;",
	"classDef cssdoc-slot fill:#f0fdf4,stroke:#4ade80,color:#14532d;",
	"classDef cssdoc-component fill:#fff7ed,stroke:#fb923c,color:#7c2d12;"
], un = (e) => {
	let t = u.as(`${A}(${T}+)`, "gu");
	return [...e.matchAll(t)].map((e) => e[1]);
}, dn = (e) => {
	if (!e.startsWith(qe)) return;
	let t = e.slice(1).trim();
	if (!t) return;
	let n = u.as(`^${Oe}$`, "u"), r = t.match(n);
	if (r) return {
		kind: r[1] === "name" || r[1] === "rule" ? "component" : r[1],
		name: r[2],
		profile: r[3],
		private: !!r[4]
	};
	let i = u.as(`^${ke}$`, "u"), a = u.as(`^${ut}$`, "u"), o = t.match(i);
	if (o && a.exec(o[1]) === null) return {
		name: o[1],
		profile: o[2],
		private: !!o[3]
	};
}, fn = (e) => e.startsWith(j) || e.startsWith(Ke) ? e.slice(1) : e, pn = (e) => {
	let t = u.as(ct, "gu");
	return e.replace(t, "&quot;");
};
function mn(e, t, n) {
	let r = u.as(`^${xe}$`, "u"), i = e.selector.match(r);
	if (i) return {
		klass: "cssdoc-slot",
		label: i[1] ? `‹content: ${i[1]}›` : "‹content›"
	};
	if (t) {
		let t = e.cardinality ? ` (${Nt(e.cardinality)})` : "", r = e.colocated ? ` + ${n.resolveComponent?.(fn(e.colocated))?.name ?? e.colocated}` : "";
		return {
			klass: "cssdoc-root",
			label: `${e.selector}${r}${t}`
		};
	}
	let a = dn(e.selector);
	if (a && (!a.kind || a.kind === "component")) {
		let e = n.resolveComponent?.(a.name), t = e?.name ?? a.name;
		return {
			klass: "cssdoc-component",
			label: a.profile ? `${t}:${a.profile}` : t,
			href: e?.href
		};
	}
	if (e.colocated) {
		let t = n.resolveComponent?.(fn(e.colocated));
		return {
			klass: "cssdoc-component",
			label: `${e.selector} + ${t?.name ?? e.colocated}`,
			href: t?.href
		};
	}
	let o = un(e.selector).filter((e) => e !== n.self);
	if (o.length) {
		let e = o.map((e) => n.resolveComponent?.(e)).filter((e) => !!e);
		if (e.length) return {
			klass: "cssdoc-component",
			label: e.map((e) => e.name).join(" | "),
			href: e.length === 1 ? e[0].href : void 0
		};
	}
	return {
		klass: "cssdoc-part",
		label: e.selector
	};
}
function hn(e, t = {}) {
	if (!e.length) return "";
	let { nodes: n, edges: r, links: i } = gn([{ roots: e }], t);
	return [
		`flowchart ${t.direction ?? "TD"}`,
		...n,
		...r,
		...i,
		...ln.map((e) => `  ${e}`)
	].join("\n");
}
function gn(e, t) {
	let n = [], r = [], i = [], a = 0, o = (e, s) => {
		if (e.scope !== void 0) {
			let t = `sg${a++}`;
			n.push(`  subgraph ${t} ["@scope ${pn(e.scope)}"]`);
			for (let t of e.children) o(t, !1);
			return n.push("  end"), t;
		}
		if (e.variants !== void 0) {
			let t = `sg${a++}`;
			n.push(`  subgraph ${t}`);
			for (let [t, r] of e.variants.entries()) {
				let e = `sg${a++}`;
				n.push(`  subgraph ${e} ["${pn(r.name ?? `Variant ${t + 1}`)}"]`);
				for (let e of r.nodes) o(e, !0);
				n.push("  end");
			}
			return n.push("  end"), t;
		}
		let c = `n${a++}`, { klass: l, label: u, href: d } = mn(e, s, t), f = e.description ? `${u} — ${e.description}` : u;
		n.push(`  ${cn[l](c, pn(f))}:::${l}`), d && i.push(`  click ${c} "${d}"`);
		for (let t of e.children) {
			let e = o(t, !1);
			r.push(`  ${c} ${sn(t.cardinality)} ${e}`);
		}
		return c;
	};
	for (let t of e) if (t.label !== void 0) {
		let e = `sg${a++}`;
		n.push(`  subgraph ${e} ["${pn(t.label)}"]`);
		for (let e of t.roots) o(e, !0);
		n.push("  end");
	} else for (let e of t.roots) o(e, !0);
	return {
		nodes: n,
		edges: r,
		links: i
	};
}
u.as(`^${dt}$`, "u"), u.as(`^${ft}$`, "u"), u.as(`^${ut}$`, "u");
function _n(e, t) {
	if (!t) return e.examples;
	let n = new Set(t.labels);
	return e.examples.filter((r, i) => {
		let a = e.exampleLabels?.[i];
		return a?.length ? a.some((e) => n.has(e)) : t.includeUnlabeled ?? !0;
	});
}
// ../node_modules/.pnpm/picocolors@1.1.1/node_modules/picocolors/picocolors.browser.js
var vn = /* @__PURE__ */ o(((e, t) => {
	var n = String, r = function() {
		return {
			isColorSupported: !1,
			reset: n,
			bold: n,
			dim: n,
			italic: n,
			underline: n,
			inverse: n,
			hidden: n,
			strikethrough: n,
			black: n,
			red: n,
			green: n,
			yellow: n,
			blue: n,
			magenta: n,
			cyan: n,
			white: n,
			gray: n,
			bgBlack: n,
			bgRed: n,
			bgGreen: n,
			bgYellow: n,
			bgBlue: n,
			bgMagenta: n,
			bgCyan: n,
			bgWhite: n,
			blackBright: n,
			redBright: n,
			greenBright: n,
			yellowBright: n,
			blueBright: n,
			magentaBright: n,
			cyanBright: n,
			whiteBright: n,
			bgBlackBright: n,
			bgRedBright: n,
			bgGreenBright: n,
			bgYellowBright: n,
			bgBlueBright: n,
			bgMagentaBright: n,
			bgCyanBright: n,
			bgWhiteBright: n
		};
	};
	t.exports = r(), t.exports.createColors = r;
})), N = /* @__PURE__ */ o(((e, t) => {
	t.exports = {};
})), yn = /* @__PURE__ */ o(((e, t) => {
	var n = vn(), r = N(), i = class e extends Error {
		constructor(t, n, r, i, a, o) {
			super(t), this.name = "CssSyntaxError", this.reason = t, a && (this.file = a), i && (this.source = i), o && (this.plugin = o), n !== void 0 && r !== void 0 && (typeof n == "number" ? (this.line = n, this.column = r) : (this.line = n.line, this.column = n.column, this.endLine = r.line, this.endColumn = r.column)), this.setMessage(), Error.captureStackTrace && Error.captureStackTrace(this, e);
		}
		setMessage() {
			this.message = this.plugin ? this.plugin + ": " : "", this.message += this.file ? this.file : "<css input>", this.line !== void 0 && (this.message += ":" + this.line + ":" + this.column), this.message += ": " + this.reason;
		}
		showSourceCode(e) {
			if (!this.source) return "";
			let t = this.source;
			e ??= n.isColorSupported;
			let i = (e) => e, a = (e) => e, o = (e) => e;
			if (e) {
				let { bold: e, gray: t, red: s } = n.createColors(!0);
				a = (t) => e(s(t)), i = (e) => t(e), r && (o = (e) => r(e));
			}
			let s = t.split(/\r?\n/), c = Math.max(this.line - 3, 0), l = Math.min(this.line + 2, s.length), u = String(l).length;
			return s.slice(c, l).map((e, t) => {
				let n = c + 1 + t, r = " " + (" " + n).slice(-u) + " | ";
				if (n === this.line) {
					if (e.length > 160) {
						let t = typeof this.endColumn == "number" ? this.endColumn : this.column, n = Math.max(0, this.column - 20), s = Math.max(this.column + 20, t + 20), c = e.slice(n, s), l = i(r.replace(/\d/g, " ")) + e.slice(0, Math.min(this.column - 1, 19)).replace(/[^\t]/g, " ");
						return a(">") + i(r) + o(c) + "\n " + l + a("^");
					}
					let t = i(r.replace(/\d/g, " ")) + e.slice(0, this.column - 1).replace(/[^\t]/g, " ");
					return a(">") + i(r) + o(e) + "\n " + t + a("^");
				}
				return " " + i(r) + o(e);
			}).join("\n");
		}
		toString() {
			let e = this.showSourceCode();
			return e &&= "\n\n" + e + "\n", this.name + ": " + this.message + e;
		}
	};
	t.exports = i, i.default = i;
})), bn = /* @__PURE__ */ o(((e, t) => {
	var n = /[\t\n\f\r "#'()/;[\\\]{}]/, r = {
		after: "\n",
		beforeClose: "\n",
		beforeComment: "\n",
		beforeDecl: "\n",
		beforeOpen: " ",
		beforeRule: "\n",
		colon: ": ",
		commentLeft: " ",
		commentRight: " ",
		emptyBody: "",
		indent: "    ",
		semicolon: !1
	};
	function i(e) {
		return e[0].toUpperCase() + e.slice(1);
	}
	function a(e, t) {
		let r = "@" + t.name, i = t.params ? e.rawValue(t, "params") : "", a = t.raws.afterName;
		return a === void 0 ? a = i ? " " : "" : a === "" && i && !n.test(i[0]) && (a = " "), r + a + i;
	}
	function o(e) {
		if (!e.prop.startsWith("--")) return !1;
		let t = e.raws.before;
		return t === void 0 || !/[^\s;]$/.test(t);
	}
	function s(e, t, n) {
		let r = n.nodes, i = r.length - 1;
		for (; i > 0 && r[i].type === "comment";) --i;
		let a = e.raw(n, "semicolon"), s = n.type === "document";
		for (let e = r.length - 1; e >= 0; e--) {
			let n = r[e], c = i !== e || a;
			!c && e < r.length - 1 && (n.type === "atrule" && !n.nodes || n.type === "decl" && o(n)) && (c = !0), t.push({
				document: s,
				node: n,
				semicolon: c
			});
		}
	}
	function c(e, t, n, r) {
		let i = e.raw(n, "between", "beforeOpen");
		e.builder(r + i + "{", n, "start");
		let a = n.nodes && n.nodes.length, o = () => {
			let t = a ? e.raw(n, "after") : e.raw(n, "after", "emptyBody");
			t && e.builder(t), e.builder("}", n, "end"), n.type === "rule" && n.raws.ownSemicolon && e.builder(n.raws.ownSemicolon, n, "end");
		};
		a ? (t.push(o), s(e, t, n)) : o();
	}
	var l = class e {
		constructor(e) {
			this.builder = e;
		}
		atrule(e, t) {
			let n = a(this, e);
			if (e.nodes) this.block(e, n);
			else {
				let r = (e.raws.between || "") + (t ? ";" : "");
				this.builder(n + r, e);
			}
		}
		beforeAfter(e, t) {
			let n;
			n = e.type === "decl" ? this.raw(e, null, "beforeDecl") : e.type === "comment" ? this.raw(e, null, "beforeComment") : t === "before" ? this.raw(e, null, "beforeRule") : this.raw(e, null, "beforeClose");
			let r = e.parent, i = 0;
			for (; r && r.type !== "root";) i += 1, r = r.parent;
			if (n.includes("\n")) {
				let t = this.raw(e, null, "indent");
				if (t.length) for (let e = 0; e < i; e++) n += t;
			}
			return n;
		}
		block(e, t) {
			let n = this.raw(e, "between", "beforeOpen");
			this.builder(t + n + "{", e, "start");
			let r;
			e.nodes && e.nodes.length ? (this.body(e), r = this.raw(e, "after")) : r = this.raw(e, "after", "emptyBody"), r && this.builder(r), this.builder("}", e, "end");
		}
		body(t) {
			let n = e.prototype, r = [
				"atrule",
				"block",
				"body",
				"rule",
				"stringify"
			].every((e) => this[e] === n[e]), i = [];
			for (s(this, i, t); i.length > 0;) {
				let e = i.pop();
				if (typeof e == "function") {
					e();
					continue;
				}
				let t = e.node, n = this.raw(t, "before");
				n && this.builder(n), r && t.type === "rule" ? c(this, i, t, this.rawValue(t, "selector")) : r && t.type === "atrule" && t.nodes ? c(this, i, t, a(this, t)) : this.stringify(t, e.semicolon);
			}
		}
		comment(e) {
			let t = this.raw(e, "left", "commentLeft"), n = this.raw(e, "right", "commentRight");
			this.builder("/*" + t + e.text + n + "*/", e);
		}
		decl(e, t) {
			let n = e.raws, r = this.raw(e, "between", "colon"), i = e.prop + r + this.rawValue(e, "value");
			e.important && (i += n.important || " !important"), t && (i += ";"), this.builder(i, e);
		}
		document(e) {
			this.body(e);
		}
		raw(e, t, n) {
			let a;
			if (n ||= t, t && (a = e.raws[t], a !== void 0)) return a;
			let o = e.parent;
			if (n === "before" && (!o || o.type === "root" && o.first === e || o && o.type === "document")) return "";
			if (!o) return r[n];
			let s = e.root(), c = s.rawCache ||= {};
			if (c[n] !== void 0) return c[n];
			if (n === "before" || n === "after") return this.beforeAfter(e, n);
			{
				let r = "raw" + i(n);
				this[r] ? a = this[r](s, e) : s.walk((e) => {
					if (a = e.raws[t], a !== void 0) return !1;
				});
			}
			return a === void 0 && (a = r[n]), c[n] = a, a;
		}
		rawBeforeClose(e) {
			let t;
			return e.walk((e) => {
				if (e.nodes && e.nodes.length > 0 && e.raws.after !== void 0) return t = e.raws.after, t.includes("\n") && (t = t.replace(/[^\n]+$/, "")), !1;
			}), t &&= t.replace(/\S/g, ""), t;
		}
		rawBeforeComment(e, t) {
			let n;
			return e.walkComments((e) => {
				if (e.raws.before !== void 0) return n = e.raws.before, n.includes("\n") && (n = n.replace(/[^\n]+$/, "")), !1;
			}), n === void 0 ? n = this.raw(t, null, "beforeDecl") : n &&= n.replace(/\S/g, ""), n;
		}
		rawBeforeDecl(e, t) {
			let n;
			return e.walkDecls((e) => {
				if (e.raws.before !== void 0) return n = e.raws.before, n.includes("\n") && (n = n.replace(/[^\n]+$/, "")), !1;
			}), n === void 0 ? n = this.raw(t, null, "beforeRule") : n &&= n.replace(/\S/g, ""), n;
		}
		rawBeforeOpen(e) {
			let t;
			return e.walk((e) => {
				if (e.type !== "decl" && (t = e.raws.between, t !== void 0)) return !1;
			}), t;
		}
		rawBeforeRule(e) {
			let t;
			return e.walk((n) => {
				if (n.nodes && (n.parent !== e || e.first !== n) && n.raws.before !== void 0) return t = n.raws.before, t.includes("\n") && (t = t.replace(/[^\n]+$/, "")), !1;
			}), t &&= t.replace(/\S/g, ""), t;
		}
		rawColon(e) {
			let t;
			return e.walkDecls((e) => {
				if (e.raws.between !== void 0) return t = e.raws.between.replace(/[^\s:]/g, ""), !1;
			}), t;
		}
		rawEmptyBody(e) {
			let t;
			return e.walk((e) => {
				if (e.nodes && e.nodes.length === 0 && (t = e.raws.after, t !== void 0)) return !1;
			}), t;
		}
		rawIndent(e) {
			if (e.raws.indent) return e.raws.indent;
			let t;
			return e.walk((n) => {
				let r = n.parent;
				if (r && r !== e && r.parent && r.parent === e && n.raws.before !== void 0) {
					let e = n.raws.before.split("\n");
					return t = e[e.length - 1], t = t.replace(/\S/g, ""), !1;
				}
			}), t;
		}
		rawSemicolon(e) {
			let t;
			return e.walk((e) => {
				if (e.nodes && e.nodes.length && e.last.type === "decl" && (t = e.raws.semicolon, t !== void 0)) return !1;
			}), t;
		}
		rawValue(e, t) {
			let n = e[t], r = e.raws[t];
			return r && r.value === n ? r.raw : n;
		}
		root(e) {
			!(e.parent && e.parent.type === "document") && e.source && e.source.input.hasBOM && this.builder("﻿", e, "start"), this.body(e), e.raws.after && this.builder(e.raws.after);
		}
		rule(e) {
			this.block(e, this.rawValue(e, "selector")), e.raws.ownSemicolon && this.builder(e.raws.ownSemicolon, e, "end");
		}
		stringify(e, t) {
			/* c8 ignore start */
			if (!this[e.type]) throw Error("Unknown AST node type " + e.type + ". Maybe you need to change PostCSS stringifier.");
			/* c8 ignore stop */
			this[e.type](e, t);
		}
	};
	t.exports = l, l.default = l;
})), xn = /* @__PURE__ */ o(((e, t) => {
	var n = bn(), r = /(<)(\/?style\b)/gi, i = /(<)(!--)/g;
	function a(e) {
		return e.includes("<") ? e.replace(r, "\\3c $2").replace(i, "\\3c $2") : e;
	}
	function o(e, t, n) {
		let r = [], i = 0, a = 0;
		for (let o = 0; o < e.length; o += 3) {
			let s = a, c = i + e[o].length;
			for (; i < c;) t[i] === n[a] ? (i += 1, a += 1) : (i += 1, a += 4);
			r.push(n.slice(s, a));
		}
		return r;
	}
	var s = class extends n {
		escapeHTML(e) {
			let t = this.builder, n, r;
			if (this.builder = (e, i, a) => {
				n ? (r += e, n.push(e, i, a)) : e.includes("<") ? (r = e, n = [
					e,
					i,
					a
				]) : t(e, i, a);
			}, e(), this.builder = t, !n) return;
			let i = a(r);
			if (i === r) for (let e = 0; e < n.length; e += 3) t(n[e], n[e + 1], n[e + 2]);
			else {
				let e = o(n, r, i);
				for (let r = 0; r < n.length; r += 3) t(e[r / 3], n[r + 1], n[r + 2]);
			}
		}
		root(e) {
			e.parent && e.parent.type === "document" ? (this.escapeHTML(() => this.body(e)), e.raws.after && this.builder(e.raws.after)) : this.escapeHTML(() => super.root(e));
		}
	};
	function c(e, t) {
		let n = new s(t);
		e.type === "root" || e.type === "document" ? n.stringify(e) : n.escapeHTML(() => n.stringify(e));
	}
	t.exports = c, c.default = c;
})), Sn = /* @__PURE__ */ o(((e, t) => {
	t.exports.isClean = Symbol("isClean"), t.exports.my = Symbol("my");
})), Cn = /* @__PURE__ */ o(((e, t) => {
	var n = yn(), r = bn(), i = xn(), { isClean: a, my: o } = Sn();
	function s(e, t) {
		let n = new e.constructor(), r = [[
			e,
			n,
			t
		]];
		for (; r.length > 0;) {
			let [e, t, n] = r.pop();
			for (let i in e) {
				if (!Object.prototype.hasOwnProperty.call(e, i) || i === "proxyCache") continue;
				let a = e[i], o = typeof a;
				if (i === "parent" && o === "object") n && (t[i] = n);
				else if (i === "source") t[i] = a;
				else if (Array.isArray(a)) {
					let e = [];
					t[i] = e;
					for (let n of a) {
						let i = new n.constructor();
						e.push(i), r.push([
							n,
							i,
							t
						]);
					}
				} else {
					if (o === "object" && a !== null) {
						let e = new a.constructor();
						r.push([
							a,
							e,
							void 0
						]), a = e;
					}
					t[i] = a;
				}
			}
		}
		return n;
	}
	function c(e, t) {
		if (t && t.offset !== void 0) return t.offset;
		let n = 1, r = 1, i = 0;
		for (let a = 0; a < e.length; a++) {
			if (r === t.line && n === t.column) {
				i = a;
				break;
			}
			e[a] === "\n" ? (n = 1, r += 1) : n += 1;
		}
		return i;
	}
	var l = class e {
		get proxyOf() {
			return this;
		}
		constructor(e = {}) {
			this.raws = {}, this[a] = !1, this[o] = !0;
			for (let t of Object.keys(e)) if (t !== "__proto__") {
				if (t === "nodes") {
					this.nodes = [];
					for (let n of e[t]) typeof n.clone == "function" && n.parent ? this.append(n.clone()) : this.append(n);
				} else this[t] = e[t];
			}
		}
		addToError(e) {
			if (e.postcssNode = this, e.stack && this.source && /\n\s{4}at /.test(e.stack)) {
				let t = this.source;
				e.stack = e.stack.replace(/\n\s{4}at /, `$&${t.input.from}:${t.start.line}:${t.start.column}$&`);
			}
			return e;
		}
		after(e) {
			return this.parent.insertAfter(this, e), this;
		}
		assign(e = {}) {
			for (let t in e) this[t] = e[t];
			return this;
		}
		before(e) {
			return this.parent.insertBefore(this, e), this;
		}
		cleanRaws(e) {
			delete this.raws.before, delete this.raws.after, e || delete this.raws.between;
		}
		clone(e = {}) {
			let t = s(this);
			for (let n in e) t[n] = e[n];
			return t;
		}
		cloneAfter(e = {}) {
			let t = this.clone(e);
			return this.parent.insertAfter(this, t), t;
		}
		cloneBefore(e = {}) {
			let t = this.clone(e);
			return this.parent.insertBefore(this, t), t;
		}
		error(e, t = {}) {
			if (this.source) {
				let { end: n, start: r } = this.rangeBy(t);
				return this.source.input.error(e, {
					column: r.column,
					line: r.line
				}, {
					column: n.column,
					line: n.line
				}, t);
			}
			return new n(e);
		}
		getProxyProcessor() {
			return {
				get(e, t) {
					return t === "proxyOf" ? e : t === "root" ? () => e.root().toProxy() : e[t];
				},
				set(e, t, n) {
					return e[t] === n || (e[t] = n, (t === "prop" || t === "value" || t === "name" || t === "params" || t === "important" ||
					/* c8 ignore next */
					t === "text") && e.markDirty()), !0;
				}
			};
		}
		/* c8 ignore next 3 */
		markClean() {
			this[a] = !0;
		}
		markDirty() {
			if (this[a]) {
				this[a] = !1;
				let e = this;
				for (; e = e.parent;) e[a] = !1;
			}
		}
		next() {
			if (!this.parent) return;
			let e = this.parent.index(this);
			return this.parent.nodes[e + 1];
		}
		positionBy(e = {}) {
			let t = "document" in this.source.input ? this.source.input.document : this.source.input.css, n = {
				column: this.source.start.column,
				line: this.source.start.line,
				offset: c(t, this.source.start)
			};
			if (e.index) n = this.positionInside(e.index);
			else if (e.word) {
				let r = t.slice(c(t, this.source.start), this.rangeBy().end.offset).indexOf(e.word);
				r !== -1 && (n = this.positionInside(r));
			}
			return n;
		}
		positionInside(e) {
			let t = this.source.start.column, n = this.source.start.line, r = "document" in this.source.input ? this.source.input.document : this.source.input.css, i = c(r, this.source.start), a = i + e;
			for (let e = i; e < a; e++) r[e] === "\n" ? (t = 1, n += 1) : t += 1;
			return {
				column: t,
				line: n,
				offset: a
			};
		}
		prev() {
			if (!this.parent) return;
			let e = this.parent.index(this);
			return this.parent.nodes[e - 1];
		}
		rangeBy(e = {}) {
			let t = "document" in this.source.input ? this.source.input.document : this.source.input.css, n = {
				column: this.source.start.column,
				line: this.source.start.line,
				offset: c(t, this.source.start)
			}, r = this.source.end ? {
				column: this.source.end.column + 1,
				line: this.source.end.line,
				offset: typeof this.source.end.offset == "number" ? this.source.end.offset : c(t, this.source.end) + 1
			} : {
				column: n.column + 1,
				line: n.line,
				offset: n.offset + 1
			};
			if (e.word) {
				let i = t.slice(c(t, this.source.start), r.offset).indexOf(e.word);
				i !== -1 && (n = this.positionInside(i), r = this.positionInside(i + e.word.length));
			} else e.start ? n = {
				column: e.start.column,
				line: e.start.line,
				offset: c(t, e.start)
			} : typeof e.index == "number" && (n = this.positionInside(e.index)), e.end ? r = {
				column: e.end.column,
				line: e.end.line,
				offset: c(t, e.end)
			} : typeof e.endIndex == "number" ? r = this.positionInside(e.endIndex) : typeof e.index == "number" && (r = this.positionInside(e.index + 1));
			return (r.line < n.line || r.line === n.line && r.column <= n.column) && (r = {
				column: n.column + 1,
				line: n.line,
				offset: n.offset + 1
			}), {
				end: r,
				start: n
			};
		}
		raw(e, t) {
			return new r().raw(this, e, t);
		}
		remove() {
			return this.parent && this.parent.removeChild(this), this.parent = void 0, this;
		}
		replaceWith(...e) {
			if (this.parent) {
				let t = this, n = !1;
				for (let r of e) r === this ? n = !0 : n ? (this.parent.insertAfter(t, r), t = r) : this.parent.insertBefore(t, r);
				n || this.remove();
			}
			return this;
		}
		root() {
			let e = this;
			for (; e.parent && e.parent.type !== "document";) e = e.parent;
			return e;
		}
		toJSON(t, n) {
			let r = n == null;
			n ||= /* @__PURE__ */ new Map();
			let i = [], a = [[
				this,
				i,
				0
			]];
			for (let t = 0; t < a.length; t++) {
				let [r, i, o] = a[t], s = {};
				i[o] = s;
				for (let t in r) {
					if (!Object.prototype.hasOwnProperty.call(r, t) || t === "parent" || t === "proxyCache") continue;
					let i = r[t];
					if (Array.isArray(i)) {
						let r = [];
						s[t] = r;
						for (let t = 0; t < i.length; t++) {
							let o = i[t];
							typeof o == "object" && o.toJSON ? o.toJSON === e.prototype.toJSON ? a.push([
								o,
								r,
								t
							]) : r[t] = o.toJSON(null, n) : r[t] = o;
						}
					} else if (typeof i == "object" && i.toJSON) i.toJSON === e.prototype.toJSON ? a.push([
						i,
						s,
						t
					]) : s[t] = i.toJSON(null, n);
					else if (t === "source") {
						if (i == null) continue;
						let e = n.get(i.input);
						e ?? (e = n.size, n.set(i.input, e)), s[t] = {
							end: i.end,
							inputId: e,
							start: i.start
						};
					} else s[t] = i;
				}
			}
			let o = i[0];
			return r && (o.inputs = [...n.keys()].map((e) => e.toJSON())), o;
		}
		toProxy() {
			return this.proxyCache ||= new Proxy(this, this.getProxyProcessor()), this.proxyCache;
		}
		toString(e = i) {
			e.stringify && (e = e.stringify);
			let t = "";
			return e(this, (e) => {
				t += e;
			}), t;
		}
		warn(e, t, n = {}) {
			let r = { node: this };
			for (let e in n) r[e] = n[e];
			return e.warn(t, r);
		}
	};
	t.exports = l, l.default = l;
})), wn = /* @__PURE__ */ o(((e, t) => {
	var n = Cn(), r = class extends n {
		constructor(e) {
			super(e), this.type = "comment";
		}
	};
	t.exports = r, r.default = r;
})), Tn = /* @__PURE__ */ o(((e, t) => {
	var n = Cn(), r = class extends n {
		get variable() {
			return this.prop.startsWith("--") || this.prop[0] === "$";
		}
		constructor(e) {
			e && e.value !== void 0 && typeof e.value != "string" && (e = {
				...e,
				value: String(e.value)
			}), super(e), this.type = "decl";
		}
	};
	t.exports = r, r.default = r;
})), En = /* @__PURE__ */ o(((e, t) => {
	var n = wn(), r = Tn(), i = Cn(), { isClean: a, my: o } = Sn(), s, c, l, u;
	function d(e) {
		let t = e.slice();
		for (; t.length > 0;) {
			let e = t.pop();
			if (delete e.source, e.nodes) {
				e.nodes = e.nodes.slice();
				for (let n of e.nodes) t.push(n);
			}
		}
		return e.slice();
	}
	function f(e) {
		let t = [e];
		for (; t.length > 0;) {
			let e = t.pop();
			if (e[a] = !1, e.proxyOf.nodes) for (let n of e.proxyOf.nodes) t.push(n);
		}
	}
	var p = class e extends i {
		get first() {
			if (this.proxyOf.nodes) return this.proxyOf.nodes[0];
		}
		get last() {
			if (this.proxyOf.nodes) return this.proxyOf.nodes[this.proxyOf.nodes.length - 1];
		}
		append(...e) {
			for (let t of e) {
				let e = this.normalize(t, this.last);
				for (let t of e) this.proxyOf.nodes.push(t);
			}
			return this.markDirty(), this;
		}
		cleanRaws(t) {
			let n = [this];
			for (; n.length > 0;) {
				let r = n.pop();
				if (r !== this && r.cleanRaws !== e.prototype.cleanRaws) r.cleanRaws(t);
				else if (i.prototype.cleanRaws.call(r, t), r.nodes) for (let e of r.nodes) n.push(e);
			}
		}
		each(e) {
			if (!this.proxyOf.nodes) return;
			let t = this.getIterator(), n, r;
			for (; this.indexes[t] < this.proxyOf.nodes.length && (n = this.indexes[t], r = e(this.proxyOf.nodes[n], n), r !== !1);) this.indexes[t] += 1;
			return delete this.indexes[t], r;
		}
		every(e) {
			return this.nodes.every(e);
		}
		getIterator() {
			this.lastEach ||= 0, this.indexes ||= {}, this.lastEach += 1;
			let e = this.lastEach;
			return this.indexes[e] = 0, e;
		}
		getProxyProcessor() {
			return {
				get(e, t) {
					return t === "proxyOf" ? e : e[t] ? t === "each" || typeof t == "string" && t.startsWith("walk") ? (...n) => e[t](...n.map((e) => typeof e == "function" ? (t, n) => e(t.toProxy(), n) : e)) : t === "every" || t === "some" ? (n) => e[t]((e, ...t) => n(e.toProxy(), ...t)) : t === "root" ? () => e.root().toProxy() : t === "nodes" ? e.nodes.map((e) => e.toProxy()) : t === "first" || t === "last" ? e[t].toProxy() : e[t] : e[t];
				},
				set(e, t, n) {
					return e[t] === n || (e[t] = n, (t === "name" || t === "params" || t === "selector") && e.markDirty()), !0;
				}
			};
		}
		index(e) {
			return typeof e == "number" ? e : (e.proxyOf && (e = e.proxyOf), this.proxyOf.nodes.indexOf(e));
		}
		insertAfter(e, t) {
			let n = this.index(e), r = this.normalize(t, this.proxyOf.nodes[n]).reverse();
			n = this.index(e);
			for (let e of r) this.proxyOf.nodes.splice(n + 1, 0, e);
			let i;
			for (let e in this.indexes) i = this.indexes[e], n < i && (this.indexes[e] = i + r.length);
			return this.markDirty(), this;
		}
		insertBefore(e, t) {
			let n = this.index(e), r = n === 0 && "prepend", i = this.normalize(t, this.proxyOf.nodes[n], r).reverse();
			n = this.index(e);
			for (let e of i) this.proxyOf.nodes.splice(n, 0, e);
			let a;
			for (let e in this.indexes) a = this.indexes[e], n <= a && (this.indexes[e] = a + i.length);
			return this.markDirty(), this;
		}
		normalize(t, i) {
			if (typeof t == "string") t = d(c(t).nodes);
			else if (t === void 0) t = [];
			else if (Array.isArray(t)) {
				t = t.slice(0);
				for (let e of t) e.parent && e.parent.removeChild(e, "ignore");
			} else if (t.type === "root" && this.type !== "document") {
				t = t.nodes.slice(0);
				for (let e of t) e.parent && e.parent.removeChild(e, "ignore");
			} else if (t.type) t = [t];
			else if (t.prop) {
				if (t.value === void 0) throw Error("Value field is missed in node creation");
				typeof t.value != "string" && (t.value = String(t.value)), t = [new r(t)];
			} else if (t.selector || t.selectors) t = [new u(t)];
			else if (t.name) t = [new s(t)];
			else if (t.text) t = [new n(t)];
			else throw Error("Unknown node type in node creation");
			return t.map((t) => (t[o] || e.rebuild(t), t = t.proxyOf, t.parent && t.parent.removeChild(t), t[a] && f(t), t.raws || (t.raws = {}), t.raws.before === void 0 && i && i.raws.before !== void 0 && (t.raws.before = i.raws.before.replace(/\S/g, "")), t.parent = this.proxyOf, t));
		}
		prepend(...e) {
			e = e.reverse();
			for (let t of e) {
				let e = this.normalize(t, this.first, "prepend").reverse();
				for (let t of e) this.proxyOf.nodes.unshift(t);
				for (let t in this.indexes) this.indexes[t] = this.indexes[t] + e.length;
			}
			return this.markDirty(), this;
		}
		push(e) {
			return e.parent = this, this.proxyOf.nodes.push(e), this;
		}
		removeAll() {
			for (let e of this.proxyOf.nodes) e.parent = void 0;
			return this.proxyOf.nodes = [], this.markDirty(), this;
		}
		removeChild(e) {
			e = this.index(e), this.proxyOf.nodes[e].parent = void 0, this.proxyOf.nodes.splice(e, 1);
			let t;
			for (let n in this.indexes) t = this.indexes[n], t >= e && (this.indexes[n] = t - 1);
			return this.markDirty(), this;
		}
		replaceValues(e, t, n) {
			return n || (n = t, t = {}), this.walkDecls((r) => {
				t.props && !t.props.includes(r.prop) || t.fast && !r.value.includes(t.fast) || (r.value = r.value.replace(e, n));
			}), this.markDirty(), this;
		}
		some(e) {
			return this.nodes.some(e);
		}
		walk(e) {
			if (!this.proxyOf.nodes) return;
			let t = [{
				iterator: this.getIterator(),
				node: this.proxyOf
			}];
			for (; t.length > 0;) {
				let { iterator: n, node: r } = t[t.length - 1], i = r.indexes[n];
				if (i >= r.proxyOf.nodes.length) {
					delete r.indexes[n], t.pop();
					let e = t[t.length - 1];
					e && (e.node.indexes[e.iterator] += 1);
					continue;
				}
				let a = r.proxyOf.nodes[i], o;
				try {
					o = e(a, i);
				} catch (e) {
					throw a.addToError(e);
				}
				if (o === !1) {
					for (let e of t) delete e.node.indexes[e.iterator];
					return !1;
				}
				a.walk && a.proxyOf.nodes ? t.push({
					iterator: a.getIterator(),
					node: a
				}) : r.indexes[n] += 1;
			}
		}
		walkAtRules(e, t) {
			return t ? e instanceof RegExp ? this.walk((n, r) => {
				if (n.type === "atrule" && e.test(n.name)) return t(n, r);
			}) : this.walk((n, r) => {
				if (n.type === "atrule" && n.name === e) return t(n, r);
			}) : (t = e, this.walk((e, n) => {
				if (e.type === "atrule") return t(e, n);
			}));
		}
		walkComments(e) {
			return this.walk((t, n) => {
				if (t.type === "comment") return e(t, n);
			});
		}
		walkDecls(e, t) {
			return t ? e instanceof RegExp ? this.walk((n, r) => {
				if (n.type === "decl" && e.test(n.prop)) return t(n, r);
			}) : this.walk((n, r) => {
				if (n.type === "decl" && n.prop === e) return t(n, r);
			}) : (t = e, this.walk((e, n) => {
				if (e.type === "decl") return t(e, n);
			}));
		}
		walkRules(e, t) {
			return t ? e instanceof RegExp ? this.walk((n, r) => {
				if (n.type === "rule" && e.test(n.selector)) return t(n, r);
			}) : this.walk((n, r) => {
				if (n.type === "rule" && n.selector === e) return t(n, r);
			}) : (t = e, this.walk((e, n) => {
				if (e.type === "rule") return t(e, n);
			}));
		}
	};
	/* c8 ignore start */
	p.registerParse = (e) => {
		c = e;
	}, p.registerRule = (e) => {
		u = e;
	}, p.registerAtRule = (e) => {
		s = e;
	}, p.registerRoot = (e) => {
		l = e;
	}, t.exports = p, p.default = p, p.rebuild = (e) => {
		let t = [e];
		for (; t.length > 0;) {
			let e = t.pop();
			if (e.type === "atrule" ? Object.setPrototypeOf(e, s.prototype) : e.type === "rule" ? Object.setPrototypeOf(e, u.prototype) : e.type === "decl" ? Object.setPrototypeOf(e, r.prototype) : e.type === "comment" ? Object.setPrototypeOf(e, n.prototype) : e.type === "root" && Object.setPrototypeOf(e, l.prototype), e[o] = !0, e.nodes) for (let n of e.nodes) t.push(n);
		}
	};
})), Dn = /* @__PURE__ */ o(((e, t) => {
	var n = En(), r = class extends n {
		constructor(e) {
			super(e), this.type = "atrule";
		}
		append(...e) {
			return this.proxyOf.nodes || (this.nodes = []), super.append(...e);
		}
		prepend(...e) {
			return this.proxyOf.nodes || (this.nodes = []), super.prepend(...e);
		}
	};
	t.exports = r, r.default = r, n.registerAtRule(r);
})), On = /* @__PURE__ */ o(((e, t) => {
	var n = En(), r, i, a = class extends n {
		constructor(e) {
			super({
				type: "document",
				...e
			}), this.nodes ||= [];
		}
		toResult(e = {}) {
			return new r(new i(), this, e).stringify();
		}
	};
	a.registerLazyResult = (e) => {
		r = e;
	}, a.registerProcessor = (e) => {
		i = e;
	}, t.exports = a, a.default = a;
})), kn = /* @__PURE__ */ o(((e, t) => {
	t.exports = {
		nanoid: (e = 21) => {
			let t = "", n = e | 0;
			for (; n-- > 0;) t += "useandom-26T198340PX75pxJACKVERYMINDBUSHWOLF_GQZbfghjklqvwyzrict"[Math.random() * 64 | 0];
			return t;
		},
		customAlphabet: (e, t = 21) => (n = t) => {
			let r = "", i = n | 0;
			for (; i-- > 0;) r += e[Math.random() * e.length | 0];
			return r;
		}
	};
})), An = /* @__PURE__ */ o(((e, t) => {
	var { existsSync: n, readFileSync: r, realpathSync: i } = N(), { dirname: a, isAbsolute: o, join: s, relative: c, sep: l } = N(), { SourceMapConsumer: u, SourceMapGenerator: d } = N();
	function f(e) {
		try {
			return i(e);
		} catch {
			return e;
		}
	}
	function p(e) {
		/* c8 ignore next 2 */
		return Buffer ? Buffer.from(e, "base64").toString() : window.atob(e);
	}
	var m = class {
		constructor(e, t) {
			if (t.map === !1) return;
			t.unsafeMap && (this.unsafeMap = !0), this.loadAnnotation(e), this.inline = this.startWith(this.annotation, "data:");
			let n = t.map ? t.map.prev : void 0, r = this.loadMap(t.from, n);
			!this.mapFile && t.from && (this.mapFile = t.from), this.mapFile && (this.root = a(this.mapFile)), r && (this.text = r);
		}
		consumer() {
			return this.consumerCache ||= new u(this.json || this.text), this.consumerCache;
		}
		decodeInline(e) {
			let t = /^data:application\/json;charset=utf-?8;base64,/, n = /^data:application\/json;base64,/, r = e.match(/^data:application\/json;charset=utf-?8,/) || e.match(/^data:application\/json,/);
			if (r) return decodeURIComponent(e.substr(r[0].length));
			let i = e.match(t) || e.match(n);
			if (i) return p(e.substr(i[0].length));
			let a = e.slice(22);
			throw a = a.slice(0, a.indexOf(",")), Error("Unsupported source map encoding " + a);
		}
		getAnnotationURL(e) {
			return e.replace(/^\/\*\s*# sourceMappingURL=/, "").trim();
		}
		isMap(e) {
			return typeof e == "object" ? typeof e.mappings == "string" || typeof e._mappings == "string" || Array.isArray(e.sections) : !1;
		}
		loadAnnotation(e) {
			let t = e.match(/\/\*\s*# sourceMappingURL=/g);
			if (!t) return;
			let n = e.lastIndexOf(t.pop()), r = e.indexOf("*/", n);
			n > -1 && r > -1 && (this.annotation = this.getAnnotationURL(e.substring(n, r)));
		}
		loadFile(e, t, i) {
			if (!i && !this.unsafeMap) {
				if (!/\.map$/i.test(e) || !t) return;
				let n = c(f(a(t)), f(e));
				if (n === ".." || n.startsWith(".." + l) || o(n)) return;
			}
			if (this.root = a(e), n(e)) return this.mapFile = e, r(e, "utf-8").toString().trim();
		}
		loadMap(e, t) {
			if (t === !1) return !1;
			if (t) {
				if (typeof t == "string") return t;
				if (typeof t == "function") {
					let n = t(e);
					if (n) {
						let t = this.loadFile(n, e, !0);
						if (!t) throw Error("Unable to load previous source map: " + n.toString());
						return t;
					}
				} else if (t instanceof u) return d.fromSourceMap(t).toString();
				else if (t instanceof d) return t.toString();
				else if (this.isMap(t)) return JSON.stringify(t);
				else throw Error("Unsupported previous source map format: " + t.toString());
			} else if (this.inline) return this.decodeInline(this.annotation);
			else if (this.annotation) {
				let t = this.annotation;
				e && (t = s(a(e), t));
				let n = this.loadFile(t, e, !1);
				if (n) try {
					/* c8 ignore next 4 */
					this.json = JSON.parse(n.replace(/^\)]}'[^\n]*\n/, ""));
				} catch {
					return;
				}
				return n;
			}
		}
		startWith(e, t) {
			return e ? e.substr(0, t.length) === t : !1;
		}
		withContent() {
			return !!(this.consumer().sourcesContent && this.consumer().sourcesContent.length > 0);
		}
	};
	t.exports = m, m.default = m;
})), jn = /* @__PURE__ */ o(((e, t) => {
	var { nanoid: n } = kn(), { isAbsolute: r, resolve: i } = N(), { SourceMapConsumer: a, SourceMapGenerator: o } = N(), { fileURLToPath: s, pathToFileURL: c } = N(), l = yn(), u = An(), d = N(), f = Symbol("lineToIndexCache"), p = !!(a && o), m = !!(i && r);
	function h(e) {
		if (e[f]) return e[f];
		let t = e.css.split("\n"), n = Array(t.length), r = 0;
		for (let e = 0, i = t.length; e < i; e++) n[e] = r, r += t[e].length + 1;
		return e[f] = n, n;
	}
	var g = class {
		get from() {
			return this.file || this.id;
		}
		constructor(e, t = {}) {
			if (e == null || typeof e == "object" && !e.toString) throw Error(`PostCSS received ${e} instead of CSS string`);
			if (this.css = e.toString(), this.css[0] === "﻿" || this.css[0] === "￾" ? (this.hasBOM = !0, this.css = this.css.slice(1)) : this.hasBOM = !1, this.document = this.css, t.document && (this.document = t.document.toString()), t.from && (this.file = !m || /^\w+:\/\//.test(t.from) || r(t.from) ? t.from : i(t.from)), m && p) {
				let e = new u(this.css, t);
				if (e.text) {
					this.map = e;
					let t = e.consumer().file;
					!this.file && t && (this.file = this.mapResolve(t));
				}
			}
			this.file || (this.id = "<input css " + n(6) + ">"), this.map && (this.map.file = this.from);
		}
		error(e, t, n, r = {}) {
			let i, a, o, s, u;
			if (t && typeof t == "object") {
				let e = t, r = n;
				if (typeof e.offset == "number") {
					s = e.offset;
					let r = this.fromOffset(s);
					t = r.line, n = r.col;
				} else t = e.line, n = e.column, s = this.fromLineAndColumn(t, n);
				if (typeof r.offset == "number") {
					o = r.offset;
					let e = this.fromOffset(o);
					a = e.line, i = e.col;
				} else a = r.line, i = r.column, o = this.fromLineAndColumn(r.line, r.column);
			} else if (n) s = this.fromLineAndColumn(t, n);
			else {
				s = t;
				let e = this.fromOffset(s);
				t = e.line, n = e.col;
			}
			let d = this.origin(t, n, a, i);
			return u = d ? new l(e, d.endLine === void 0 ? d.line : {
				column: d.column,
				line: d.line
			}, d.endLine === void 0 ? d.column : {
				column: d.endColumn,
				line: d.endLine
			}, d.source, d.file, r.plugin) : new l(e, a === void 0 ? t : {
				column: n,
				line: t
			}, a === void 0 ? n : {
				column: i,
				line: a
			}, this.css, this.file, r.plugin), u.input = {
				column: n,
				endColumn: i,
				endLine: a,
				endOffset: o,
				line: t,
				offset: s,
				source: this.css
			}, this.file && (c && (u.input.url = c(this.file).toString()), u.input.file = this.file), u;
		}
		fromLineAndColumn(e, t) {
			return h(this)[e - 1] + t - 1;
		}
		fromOffset(e) {
			let t = h(this), n = t[t.length - 1], r = 0;
			if (e >= n) r = t.length - 1;
			else {
				let n = t.length - 2, i;
				for (; r < n;) if (i = r + (n - r >> 1), e < t[i]) n = i - 1;
				else if (e >= t[i + 1]) r = i + 1;
				else {
					r = i;
					break;
				}
			}
			return {
				col: e - t[r] + 1,
				line: r + 1
			};
		}
		mapResolve(e) {
			return /^\w+:\/\//.test(e) ? e : i(this.map.consumer().sourceRoot || this.map.root || ".", e);
		}
		origin(e, t, n, a) {
			if (!this.map) return !1;
			let o = this.map.consumer(), l = o.originalPositionFor({
				column: t - 1,
				line: e
			});
			if (!l.source) return !1;
			let u;
			if (typeof n == "number") {
				let e = o.originalPositionFor({
					column: a - 1,
					line: n
				});
				e.source && (u = e);
			}
			let d;
			d = r(l.source) ? c(l.source) : new URL(l.source, c(this.map.mapFile || i(".") + "/"));
			let f = {
				column: l.column + 1,
				endColumn: u && u.column + 1,
				endLine: u && u.line,
				line: l.line,
				url: d.toString()
			};
			if (d.protocol === "file:") {
				if (s) f.file = s(d);
				else
 /* c8 ignore next 2 */
				throw Error("file: protocol is not available in this PostCSS build");
			}
			let p = o.sourceContentFor(l.source);
			return p && (f.source = p), f;
		}
		toJSON() {
			let e = {};
			for (let t of [
				"hasBOM",
				"css",
				"file",
				"id"
			]) this[t] != null && (e[t] = this[t]);
			return this.map && (e.map = { ...this.map }, e.map.consumerCache && (e.map.consumerCache = void 0)), e;
		}
	};
	t.exports = g, g.default = g, d && d.registerInput && d.registerInput(g);
})), Mn = /* @__PURE__ */ o(((e, t) => {
	var n = En(), r, i, a = class extends n {
		constructor(e) {
			super(e), this.type = "root", this.nodes ||= [];
		}
		normalize(e, t, n) {
			let r = /* @__PURE__ */ new Set();
			for (let t of Array.isArray(e) ? e : [e]) t && typeof t == "object" && !t.parent && t.raws && t.raws.before !== void 0 && r.add(t.raws);
			let i = super.normalize(e);
			if (t) {
				if (n === "prepend") this.nodes.length > 1 ? t.raws.before = this.nodes[1].raws.before : delete t.raws.before;
				else if (this.first !== t) for (let e of i) r.has(e.raws) || (e.raws.before = t.raws.before);
			}
			return i;
		}
		removeChild(e, t) {
			let n = this.index(e);
			return !t && n === 0 && this.nodes.length > 1 && (this.nodes[1].raws.before = this.nodes[n].raws.before), super.removeChild(e);
		}
		toResult(e = {}) {
			return new r(new i(), this, e).stringify();
		}
	};
	a.registerLazyResult = (e) => {
		r = e;
	}, a.registerProcessor = (e) => {
		i = e;
	}, t.exports = a, a.default = a, n.registerRoot(a);
})), Nn = /* @__PURE__ */ o(((e, t) => {
	var n = {
		comma(e) {
			return n.split(e, [","], !0);
		},
		space(e) {
			return n.split(e, [
				" ",
				"\n",
				"	"
			]);
		},
		split(e, t, n) {
			if (typeof e != "string") return [];
			let r = [], i = "", a = !1, o = 0, s = !1, c = "", l = !1, u = !1;
			for (let d = 0; d < e.length; d++) {
				let f = e[d];
				if (u) i += f, f === "*" && e[d + 1] === "/" && (i += "/", d += 1, u = !1);
				else {
					if (l) l = !1;
					else if (f === "\\") l = !0;
					else if (s) f === c && (s = !1);
					else if (f === "\"" || f === "'") s = !0, c = f;
					else if (f === "/" && e[d + 1] === "*") {
						i += "/*", d += 1, u = !0;
						continue;
					} else f === "(" ? o += 1 : f === ")" ? o > 0 && --o : o === 0 && t.includes(f) && (a = !0);
					if (a) {
						let e = i.trim();
						(n || e !== "") && r.push(e), i = "", a = !1;
					} else i += f;
				}
			}
			let d = i.trim();
			return (n || d !== "") && r.push(d), r;
		}
	};
	t.exports = n, n.default = n;
})), Pn = /* @__PURE__ */ o(((e, t) => {
	var n = En(), r = Nn(), i = class extends n {
		get selectors() {
			return r.comma(this.selector);
		}
		set selectors(e) {
			let t = this.selector ? this.selector.match(/,\s*/) : null, n = t ? t[0] : "," + this.raw("between", "beforeOpen");
			this.selector = e.join(n);
		}
		constructor(e) {
			super(e), this.type = "rule", this.nodes ||= [];
		}
	};
	t.exports = i, i.default = i, n.registerRule(i);
})), Fn = /* @__PURE__ */ o(((e, t) => {
	var n = Dn(), r = wn(), i = Tn(), a = jn(), o = An(), s = Mn(), c = Pn();
	function l(e, t) {
		return e.inputs ? e.inputs.map((e) => {
			let t = {
				...e,
				__proto__: a.prototype
			};
			return t.map &&= {
				...t.map,
				__proto__: o.prototype
			}, t;
		}) : t;
	}
	function u(e, t, a) {
		let o = { ...e };
		if (delete o.inputs, delete o.nodes, o.source) {
			let { inputId: e, ...n } = o.source;
			o.source = n, e != null && (o.source.input = t[e]);
		}
		let l;
		if (o.type === "root") l = new s(o);
		else if (o.type === "decl") l = new i(o);
		else if (o.type === "rule") l = new c(o);
		else if (o.type === "comment") l = new r(o);
		else if (o.type === "atrule") l = new n(o);
		else throw Error("Unknown node type: " + e.type);
		if (a) {
			l.nodes = a;
			for (let e of a) e.parent = l;
		}
		return l;
	}
	function d(e, t) {
		if (Array.isArray(e)) return e.map((e) => d(e));
		let n, r = [{
			childIndex: 0,
			children: [],
			inputs: l(e, t),
			json: e
		}];
		for (; r.length > 0;) {
			let e = r[r.length - 1], t = e.json.nodes;
			if (t && e.childIndex < t.length) {
				let n = t[e.childIndex];
				e.childIndex += 1, r.push({
					childIndex: 0,
					children: [],
					inputs: l(n, e.inputs),
					json: n
				});
				continue;
			}
			r.pop();
			let i = u(e.json, e.inputs, t ? e.children : void 0);
			r.length > 0 ? r[r.length - 1].children.push(i) : n = i;
		}
		return n;
	}
	t.exports = d, d.default = d;
})), In = /* @__PURE__ */ o(((e, t) => {
	var { dirname: n, relative: r, resolve: i, sep: a } = N(), { SourceMapConsumer: o, SourceMapGenerator: s } = N(), { pathToFileURL: c } = N(), l = jn(), u = !!(o && s), d = !!(n && i && r && a);
	t.exports = class {
		constructor(e, t, n, r) {
			this.stringify = e, this.mapOpts = n.map || {}, this.root = t, this.opts = n, this.css = r, this.originalCSS = r, this.usesFileUrls = !this.mapOpts.from && this.mapOpts.absolute, this.memoizedFileURLs = /* @__PURE__ */ new Map(), this.memoizedPaths = /* @__PURE__ */ new Map(), this.memoizedURLs = /* @__PURE__ */ new Map();
		}
		addAnnotation() {
			let e;
			e = this.isInline() ? "data:application/json;base64," + this.toBase64(this.map.toString()) : typeof this.mapOpts.annotation == "string" ? this.mapOpts.annotation : typeof this.mapOpts.annotation == "function" ? this.mapOpts.annotation(this.opts.to, this.root) : this.outputFile() + ".map";
			let t = "\n";
			this.css.includes("\r\n") && (t = "\r\n"), this.css += t + "/*# sourceMappingURL=" + e + " */";
		}
		applyPrevMaps() {
			for (let e of this.previous()) {
				let t = this.toUrl(this.path(e.file)), r = e.root || n(e.file), i;
				this.mapOpts.sourcesContent === !1 ? (i = new o(e.text), i.sourcesContent && (i.sourcesContent = null)) : i = e.consumer(), this.map.applySourceMap(i, t, this.toUrl(this.path(r)));
			}
		}
		clearAnnotation() {
			if (this.mapOpts.annotation !== !1) {
				if (this.root) {
					let e;
					for (let t = this.root.nodes.length - 1; t >= 0; t--) e = this.root.nodes[t], e.type === "comment" && e.text.startsWith("# sourceMappingURL=") && this.root.removeChild(t);
				} else if (this.css) {
					let e = "", t = 0, n;
					for (; (n = this.css.indexOf("/*# sourceMappingURL=", t)) !== -1;) {
						let r = this.css.indexOf("*/", n + 21);
						if (r === -1) break;
						if (r + 2 === this.css.length || /[\t\n\f\r ]/.test(this.css[r + 2])) for (; n > t && (this.css[n - 1] === "\n" || this.css[n - 1] === "\r");) n--;
						e += this.css.slice(t, n), t = r + 2;
					}
					t > 0 && (this.css = e + this.css.slice(t));
				}
			}
		}
		generate() {
			if (this.clearAnnotation(), d && u && this.isMap()) return this.generateMap();
			{
				let e = "";
				return this.stringify(this.root, (t) => {
					e += t;
				}), [e];
			}
		}
		generateMap() {
			if (this.root) this.generateString();
			else if (this.previous().length === 1) {
				let e = this.previous()[0].consumer();
				e.file = this.outputFile(), this.map = s.fromSourceMap(e, { ignoreInvalidMapping: !0 });
			} else this.map = new s({
				file: this.outputFile(),
				ignoreInvalidMapping: !0
			}), this.map.addMapping({
				generated: {
					column: 0,
					line: 1
				},
				original: {
					column: 0,
					line: 1
				},
				source: this.opts.from ? this.toUrl(this.path(this.opts.from)) : "<no source>"
			});
			return this.isSourcesContent() && this.setSourcesContent(), this.root && this.previous().length > 0 && this.applyPrevMaps(), this.isAnnotation() && this.addAnnotation(), this.isInline() ? [this.css] : [this.css, this.map];
		}
		generateString() {
			this.css = "", this.map = new s({
				file: this.outputFile(),
				ignoreInvalidMapping: !0
			});
			let e = 1, t = 1, n = "<no source>", r = {
				generated: {
					column: 0,
					line: 0
				},
				original: {
					column: 0,
					line: 0
				},
				source: ""
			}, i, a;
			this.stringify(this.root, (o, s, c) => {
				if (this.css += o, s && c !== "end" && (r.generated.line = e, r.generated.column = t - 1, s.source && s.source.start ? (r.source = this.sourcePath(s), r.original.line = s.source.start.line, r.original.column = s.source.start.column - 1, this.map.addMapping(r)) : (r.source = n, r.original.line = 1, r.original.column = 0, this.map.addMapping(r))), a = o.match(/\n/g), a ? (e += a.length, i = o.lastIndexOf("\n"), t = o.length - i) : t += o.length, s && c !== "start") {
					let i = s.parent || { raws: {} };
					(!(s.type === "decl" || s.type === "atrule" && !s.nodes) || s !== i.last || i.raws.semicolon) && (s.source && s.source.end ? (r.source = this.sourcePath(s), r.original.line = s.source.end.line, r.original.column = s.source.end.column - 1, r.generated.line = e, r.generated.column = t - 2, this.map.addMapping(r)) : (r.source = n, r.original.line = 1, r.original.column = 0, r.generated.line = e, r.generated.column = t - 1, this.map.addMapping(r)));
				}
			});
		}
		isAnnotation() {
			return this.isInline() ? !0 : this.mapOpts.annotation === void 0 ? !this.previous().length || this.previous().some((e) => e.annotation) : this.mapOpts.annotation;
		}
		isInline() {
			if (this.mapOpts.inline !== void 0) return this.mapOpts.inline;
			let e = this.mapOpts.annotation;
			return e !== void 0 && e !== !0 ? !1 : !this.previous().length || this.previous().some((e) => e.inline);
		}
		isMap() {
			return this.opts.map === void 0 ? this.previous().length > 0 : !!this.opts.map;
		}
		isSourcesContent() {
			return this.mapOpts.sourcesContent === void 0 ? !this.previous().length || this.previous().some((e) => e.withContent()) : this.mapOpts.sourcesContent;
		}
		outputFile() {
			return this.opts.to ? this.path(this.opts.to) : this.opts.from ? this.path(this.opts.from) : "to.css";
		}
		path(e) {
			if (this.mapOpts.absolute || e.charCodeAt(0) === 60 || /^\w+:\/\//.test(e)) return e;
			let t = this.memoizedPaths.get(e);
			if (t) return t;
			let a = this.opts.to ? n(this.opts.to) : ".";
			typeof this.mapOpts.annotation == "string" && (a = n(i(a, this.mapOpts.annotation)));
			let o = r(a, e);
			return this.memoizedPaths.set(e, o), o;
		}
		previous() {
			if (!this.previousMaps) {
				if (this.previousMaps = [], this.root) this.root.walk((e) => {
					if (e.source && e.source.input.map) {
						let t = e.source.input.map;
						this.previousMaps.includes(t) || this.previousMaps.push(t);
					}
				});
				else {
					let e = new l(this.originalCSS, this.opts);
					e.map && this.previousMaps.push(e.map);
				}
			}
			return this.previousMaps;
		}
		setSourcesContent() {
			let e = {};
			if (this.root) this.root.walk((t) => {
				if (t.source) {
					let n = t.source.input.from;
					if (n && !e[n]) {
						e[n] = !0;
						let r = this.usesFileUrls ? this.toFileUrl(n) : this.toUrl(this.path(n));
						this.map.setSourceContent(r, t.source.input.css);
					}
				}
			});
			else if (this.css) {
				let e = this.opts.from ? this.toUrl(this.path(this.opts.from)) : "<no source>";
				this.map.setSourceContent(e, this.css);
			}
		}
		sourcePath(e) {
			return this.mapOpts.from ? this.toUrl(this.mapOpts.from) : this.usesFileUrls ? this.toFileUrl(e.source.input.from) : this.toUrl(this.path(e.source.input.from));
		}
		toBase64(e) {
			return Buffer ? Buffer.from(e).toString("base64") : window.btoa(unescape(encodeURIComponent(e)));
		}
		toFileUrl(e) {
			let t = this.memoizedFileURLs.get(e);
			if (t) return t;
			if (c) {
				let t = c(e).toString();
				return this.memoizedFileURLs.set(e, t), t;
			}
			throw Error("`map.absolute` option is not available in this PostCSS build");
		}
		toUrl(e) {
			let t = this.memoizedURLs.get(e);
			if (t) return t;
			a === "\\" && (e = e.replace(/\\/g, "/"));
			let n = encodeURI(e).replace(/[#?]/g, encodeURIComponent);
			return this.memoizedURLs.set(e, n), n;
		}
	};
})), Ln = /* @__PURE__ */ o(((e, t) => {
	var n = /[\t\n\f\r "#'()/;[\\\]{}]/g, r = /[\t\n\f\r !"#'():;@[\\\]{}]|\/(?=\*)/g, i = /.[\r\n"'(/\\]/, a = /[\da-f]/i, o = /(^|[\t\n\f\r "'(),/:;[\]{}])url$/i, s = /[\t\n\f\r ]*["']/y;
	t.exports = function(e, t = {}) {
		let c = e.css.valueOf(), l = t.ignoreErrors, u, d, f, p, m, h, g, _, v = c.length, y = 0, b = [], x = -1;
		function S() {
			return y;
		}
		function ee(t) {
			throw e.error("Unclosed " + t, y);
		}
		function te() {
			return b.length === 0 && y >= v;
		}
		function C(e) {
			if (b.length) return b.pop();
			if (y >= v) return;
			let t = e ? e.ignoreUnclosed : !1;
			switch (u = c.charCodeAt(y), u) {
				case 10:
				case 32:
				case 9:
				case 13:
				case 12:
					p = y;
					do
						p += 1, u = c.charCodeAt(p);
					while (u === 32 || u === 10 || u === 9 || u === 13 || u === 12);
					h = ["space", c.slice(y, p)], y = p - 1;
					break;
				case 91:
				case 93:
				case 123:
				case 125:
				case 58:
				case 59:
				case 41: {
					let e = String.fromCharCode(u);
					h = [
						e,
						e,
						y
					];
					break;
				}
				case 40:
					if (s.lastIndex = y + 1, o.test(c.substring(y - 4, y)) && !s.test(c)) {
						p = y;
						do {
							if (g = !1, p = c.indexOf(")", p + 1), p === -1) {
								if (l || t) {
									p = y;
									break;
								}
								ee("bracket");
							}
							for (_ = p; c.charCodeAt(_ - 1) === 92;) --_, g = !g;
						} while (g);
						h = [
							"brackets",
							c.slice(y, p + 1),
							y,
							p
						], y = p;
					} else y <= x ? h = [
						"(",
						"(",
						y
					] : (p = c.indexOf(")", y + 1), d = c.slice(y, p + 1), p === -1 || i.test(d) ? (x = p === -1 ? v : p, h = [
						"(",
						"(",
						y
					]) : (h = [
						"brackets",
						d,
						y,
						p
					], y = p));
					break;
				case 39:
				case 34:
					m = u === 39 ? "'" : "\"", p = y;
					do {
						if (g = !1, p = c.indexOf(m, p + 1), p === -1) {
							if (l || t) {
								p = y + 1;
								break;
							}
							ee("string");
						}
						for (_ = p; c.charCodeAt(_ - 1) === 92;) --_, g = !g;
					} while (g);
					h = [
						"string",
						c.slice(y, p + 1),
						y,
						p
					], y = p;
					break;
				case 64:
					n.lastIndex = y + 1, n.test(c), p = n.lastIndex === 0 ? c.length - 1 : n.lastIndex - 2, h = [
						"at-word",
						c.slice(y, p + 1),
						y,
						p
					], y = p;
					break;
				case 92:
					for (p = y, f = !0; c.charCodeAt(p + 1) === 92;) p += 1, f = !f;
					if (u = c.charCodeAt(p + 1), f && u !== 47 && u !== 32 && u !== 10 && u !== 9 && u !== 13 && u !== 12 && (p += 1, a.test(c.charAt(p)))) {
						for (; a.test(c.charAt(p + 1));) p += 1;
						c.charCodeAt(p + 1) === 32 && (p += 1);
					}
					h = [
						"word",
						c.slice(y, p + 1),
						y,
						p
					], y = p;
					break;
				default: u === 47 && c.charCodeAt(y + 1) === 42 ? (p = c.indexOf("*/", y + 2) + 1, p === 0 && (l || t ? p = c.length : ee("comment")), h = [
					"comment",
					c.slice(y, p + 1),
					y,
					p
				], y = p) : (r.lastIndex = y + 1, r.test(c), p = r.lastIndex === 0 ? c.length - 1 : r.lastIndex - 2, h = [
					"word",
					c.slice(y, p + 1),
					y,
					p
				], y = p);
			}
			return y++, h;
		}
		function ne(e) {
			b.push(e);
		}
		return {
			back: ne,
			endOfFile: te,
			nextToken: C,
			position: S
		};
	};
})), Rn = /* @__PURE__ */ o(((e, t) => {
	var n = Dn(), r = wn(), i = Tn(), a = Mn(), o = Pn(), s = Ln(), c = {
		empty: !0,
		space: !0
	};
	function l(e) {
		for (let t = e.length - 1; t >= 0; t--) {
			let n = e[t], r = n[3] || n[2];
			if (r) return r;
		}
	}
	function u(e, t, n) {
		let r = "";
		for (let i = t; i < n; i++) r += e[i][1];
		return r;
	}
	t.exports = class {
		constructor(e) {
			this.input = e, this.root = new a(), this.current = this.root, this.spaces = "", this.semicolon = !1, this.createTokenizer(), this.root.source = {
				input: e,
				start: {
					column: 1,
					line: 1,
					offset: 0
				}
			};
		}
		atrule(e) {
			let t = new n();
			t.name = e[1].slice(1), t.name === "" && this.unnamedAtrule(t, e), this.init(t, e[2]);
			let r, i, a, o = !1, s = !1, c = [], l = [];
			for (; !this.tokenizer.endOfFile();) {
				if (e = this.tokenizer.nextToken(), r = e[0], r === "(" || r === "[" ? l.push(r === "(" ? ")" : "]") : r === "{" && l.length > 0 ? l.push("}") : r === l[l.length - 1] && l.pop(), l.length === 0) {
					if (r === ";") {
						t.source.end = this.getPosition(e[2]), t.source.end.offset++, this.semicolon = !0;
						break;
					}
					if (r === "{") {
						s = !0;
						break;
					}
					if (r === "}") {
						if (c.length > 0) {
							for (a = c.length - 1, i = c[a]; i && i[0] === "space";) i = c[--a];
							i && (t.source.end = this.getPosition(i[3] || i[2]), t.source.end.offset++);
						}
						this.end(e);
						break;
					}
					c.push(e);
				} else c.push(e);
				if (this.tokenizer.endOfFile()) {
					o = !0;
					break;
				}
			}
			t.raws.between = this.spacesAndCommentsFromEnd(c), c.length ? (t.raws.afterName = this.spacesAndCommentsFromStart(c), this.raw(t, "params", c), o && (e = c[c.length - 1], t.source.end = this.getPosition(e[3] || e[2]), t.source.end.offset++, this.spaces = t.raws.between, t.raws.between = "")) : (t.raws.afterName = "", t.params = ""), s && (t.nodes = [], this.current = t);
		}
		checkMissedSemicolon(e) {
			let t = this.colon(e);
			if (t === !1) return;
			let n = 0, r;
			for (let i = t - 1; i >= 0 && (r = e[i], !(r[0] !== "space" && (n += 1, n === 2))); i--);
			throw this.input.error("Missed semicolon", r[0] === "word" ? r[3] + 1 : r[2]);
		}
		colon(e) {
			let t = 0, n, r, i;
			for (let [a, o] of e.entries()) {
				if (r = o, i = r[0], i === "(" && (t += 1), i === ")" && --t, t === 0 && i === ":") {
					if (!n) this.doubleColon(r);
					else if (n[0] === "word" && n[1] === "progid") continue;
					else return a;
				}
				n = r;
			}
			return !1;
		}
		comment(e) {
			let t = new r();
			this.init(t, e[2]), t.source.end = this.getPosition(e[3] || e[2]), t.source.end.offset++;
			let n = e[1].slice(2, -2);
			if (!n.trim()) t.text = "", t.raws.left = n, t.raws.right = "";
			else {
				let e = n.match(/^(\s*)([^]*\S)(\s*)$/);
				t.text = e[2], t.raws.left = e[1], t.raws.right = e[3];
			}
		}
		createTokenizer() {
			this.tokenizer = s(this.input);
		}
		decl(e, t) {
			let n = new i();
			this.init(n, e[0][2]);
			let r = e[e.length - 1];
			r[0] === ";" && (this.semicolon = !0, e.pop()), n.source.end = this.getPosition(r[3] || r[2] || l(e)), n.source.end.offset++;
			let a = 0;
			for (; e[a][0] !== "word";) a === e.length - 1 && this.unknownWord([e[a]]), a++;
			n.raws.before += u(e, 0, a), n.source.start = this.getPosition(e[a][2]);
			let o = a;
			for (; a < e.length;) {
				let t = e[a][0];
				if (t === ":" || t === "space" || t === "comment") break;
				a++;
			}
			n.prop = u(e, o, a);
			let s = a, c;
			for (; a < e.length && (c = e[a], a++, c[0] !== ":");) c[0] === "word" && /\w/.test(c[1]) && this.unknownWord([c]);
			n.raws.between = u(e, s, a), (n.prop[0] === "_" || n.prop[0] === "*") && (n.raws.before += n.prop[0], n.prop = n.prop.slice(1));
			let d = a;
			for (; a < e.length;) {
				let t = e[a][0];
				if (t !== "space" && t !== "comment") break;
				a++;
			}
			let f = e.slice(d, a);
			e = e.slice(a), this.precheckMissedSemicolon(e);
			for (let t = e.length - 1; t >= 0; t--) {
				if (c = e[t], c[1].toLowerCase() === "!important") {
					n.important = !0;
					let r = this.stringFrom(e, t);
					r = this.spacesFromEnd(e) + r, r !== " !important" && (n.raws.important = r);
					break;
				}
				if (c[1].toLowerCase() === "important") {
					let r = e.slice(0), i = "";
					for (let e = t; e > 0; e--) {
						let t = r[e][0];
						if (i.trim().startsWith("!") && t !== "space") break;
						i = r.pop()[1] + i;
					}
					i.trim().startsWith("!") && (n.important = !0, n.raws.important = i, e = r);
				}
				if (c[0] !== "space" && c[0] !== "comment") break;
			}
			e.some((e) => e[0] !== "space" && e[0] !== "comment") && (n.raws.between += f.map((e) => e[1]).join(""), f = []), this.raw(n, "value", f.concat(e), t), n.value.includes(":") && !t && this.checkMissedSemicolon(e);
		}
		doubleColon(e) {
			throw this.input.error("Double colon", { offset: e[2] }, { offset: e[2] + e[1].length });
		}
		emptyRule(e) {
			let t = new o();
			this.init(t, e[2]), t.selector = "", t.raws.between = "", this.current = t;
		}
		end(e) {
			this.current.nodes && this.current.nodes.length && (this.current.raws.semicolon = this.semicolon), this.semicolon = !1, this.current.raws.after = (this.current.raws.after || "") + this.spaces, this.spaces = "", this.current.parent ? (this.current.source.end = this.getPosition(e[2]), this.current.source.end.offset++, this.current = this.current.parent) : this.unexpectedClose(e);
		}
		endFile() {
			this.current.parent && this.unclosedBlock(), this.current.nodes && this.current.nodes.length && (this.current.raws.semicolon = this.semicolon), this.current.raws.after = (this.current.raws.after || "") + this.spaces, this.root.source.end = this.getPosition(this.tokenizer.position());
		}
		freeSemicolon(e) {
			if (this.spaces += e[1], this.current.nodes) {
				let t = this.current.nodes[this.current.nodes.length - 1];
				t && t.type === "rule" && !t.raws.ownSemicolon && (t.raws.ownSemicolon = this.spaces, this.spaces = "", t.source.end = this.getPosition(e[2]), t.source.end.offset++);
			}
		}
		getPosition(e) {
			let t = this.input.fromOffset(e);
			return {
				column: t.col,
				line: t.line,
				offset: e
			};
		}
		init(e, t) {
			this.current.push(e), e.source = {
				input: this.input,
				start: this.getPosition(t)
			}, e.raws.before = this.spaces, this.spaces = "", e.type !== "comment" && (this.semicolon = !1);
		}
		other(e) {
			let t = !1, n = null, r = !1, i = null, a = [], o = e[1].startsWith("--"), s = [], c = e;
			for (; c;) {
				if (n = c[0], s.push(c), n === "(" || n === "[") i ||= c, a.push(n === "(" ? ")" : "]");
				else if (o && r && n === "{") i ||= c, a.push("}");
				else if (a.length === 0) {
					if (n === ";") {
						if (r) {
							this.decl(s, o);
							return;
						}
						break;
					}
					if (n === "{") {
						this.rule(s);
						return;
					}
					if (n === "}") {
						this.tokenizer.back(s.pop()), t = !0;
						break;
					}
					n === ":" && (r = !0);
				} else n === a[a.length - 1] && (a.pop(), a.length === 0 && (i = null));
				c = this.tokenizer.nextToken();
			}
			if (this.tokenizer.endOfFile() && (t = !0), a.length > 0 && this.unclosedBracket(i), t && r) {
				if (!o) for (; s.length && (c = s[s.length - 1][0], c === "space" || c === "comment");) this.tokenizer.back(s.pop());
				this.decl(s, o);
			} else this.unknownWord(s);
		}
		parse() {
			let e;
			for (; !this.tokenizer.endOfFile();) switch (e = this.tokenizer.nextToken(), e[0]) {
				case "space":
					this.spaces += e[1];
					break;
				case ";":
					this.freeSemicolon(e);
					break;
				case "}":
					this.end(e);
					break;
				case "comment":
					this.comment(e);
					break;
				case "at-word":
					this.atrule(e);
					break;
				case "{":
					this.emptyRule(e);
					break;
				default: this.other(e);
			}
			this.endFile();
		}
		precheckMissedSemicolon() {}
		raw(e, t, n, r) {
			let i, a, o = n.length, s = "", l = "", u = !0, d, f;
			for (let e = 0; e < o; e += 1) i = n[e], a = i[0], a === "space" && e === o - 1 && !r ? u = !1 : a === "comment" ? (f = n[e - 1] ? n[e - 1][0] : "empty", d = n[e + 1] ? n[e + 1][0] : "empty", !c[f] && !c[d] ? l === "," ? u = !1 : (s += i[1], l = i[1].slice(-1)) : u = !1) : (s += i[1], l = i[1].slice(-1));
			if (!u) {
				let r = n.reduce((e, t) => e + t[1], "");
				e.raws[t] = {
					raw: r,
					value: s
				};
			}
			e[t] = s;
		}
		rule(e) {
			e.pop();
			let t = new o();
			this.init(t, e[0][2]), t.raws.between = this.spacesAndCommentsFromEnd(e), this.raw(t, "selector", e), this.current = t;
		}
		spacesAndCommentsFromEnd(e) {
			let t, n = "";
			for (; e.length && (t = e[e.length - 1][0], t === "space" || t === "comment");) n = e.pop()[1] + n;
			return n;
		}
		spacesAndCommentsFromStart(e) {
			let t, n = "";
			for (; e.length && (t = e[0][0], t === "space" || t === "comment");) n += e.shift()[1];
			return n;
		}
		spacesFromEnd(e) {
			let t, n = "";
			for (; e.length && (t = e[e.length - 1][0], t === "space");) n = e.pop()[1] + n;
			return n;
		}
		stringFrom(e, t) {
			let n = "";
			for (let r = t; r < e.length; r++) n += e[r][1];
			return e.splice(t, e.length - t), n;
		}
		unclosedBlock() {
			let e = this.current.source.start;
			throw this.input.error("Unclosed block", e.line, e.column);
		}
		unclosedBracket(e) {
			throw this.input.error("Unclosed bracket", { offset: e[2] }, { offset: e[2] + 1 });
		}
		unexpectedClose(e) {
			throw this.input.error("Unexpected }", { offset: e[2] }, { offset: e[2] + 1 });
		}
		unknownWord(e) {
			throw this.input.error("Unknown word " + e[0][1], { offset: e[0][2] }, { offset: e[0][2] + e[0][1].length });
		}
		unnamedAtrule(e, t) {
			throw this.input.error("At-rule without name", { offset: t[2] }, { offset: t[2] + t[1].length });
		}
	};
})), zn = /* @__PURE__ */ o(((e, t) => {
	var n = En(), r = jn(), i = Rn();
	function a(e, t) {
		let n = new i(new r(e, t));
		try {
			n.parse();
		} catch (e) {
			throw process.env.NODE_ENV !== "production" && e.name === "CssSyntaxError" && t && t.from && (/\.scss$/i.test(t.from) ? e.message += "\nYou tried to parse SCSS with the standard CSS parser; try again with the postcss-scss parser" : /\.sass/i.test(t.from) ? e.message += "\nYou tried to parse Sass with the standard CSS parser; try again with the postcss-sass parser" : /\.less$/i.test(t.from) && (e.message += "\nYou tried to parse Less with the standard CSS parser; try again with the postcss-less parser")), e;
		}
		return n.root;
	}
	t.exports = a, a.default = a, n.registerParse(a);
})), Bn = /* @__PURE__ */ o(((e, t) => {
	var n = En(), { my: r } = Sn(), i = class {
		constructor(e, t = {}) {
			if (this.type = "warning", this.text = e, t.node && t.node.source) {
				t.node[r] || n.rebuild(t.node);
				let e = t.node.rangeBy(t);
				this.line = e.start.line, this.column = e.start.column, this.endLine = e.end.line, this.endColumn = e.end.column;
			}
			for (let e in t) this[e] = t[e];
		}
		toString() {
			return this.node ? this.node.error(this.text, {
				index: this.index,
				plugin: this.plugin,
				start: this.start,
				word: this.word
			}).message : this.plugin ? this.plugin + ": " + this.text : this.text;
		}
	};
	t.exports = i, i.default = i;
})), Vn = /* @__PURE__ */ o(((e, t) => {
	var n = Bn(), r = class {
		get content() {
			return this.css;
		}
		constructor(e, t, n) {
			this.processor = e, this.messages = [], this.root = t, this.opts = n, this.css = "", this.map = void 0;
		}
		toString() {
			return this.css;
		}
		warn(e, t = {}) {
			t.plugin || this.lastPlugin && this.lastPlugin.postcssPlugin && (t.plugin = this.lastPlugin.postcssPlugin);
			let r = new n(e, t);
			return this.messages.push(r), r;
		}
		warnings() {
			return this.messages.filter((e) => e.type === "warning");
		}
	};
	t.exports = r, r.default = r;
})), Hn = /* @__PURE__ */ o(((e, t) => {
	var n = {};
	t.exports = function(e) {
		n[e] || (n[e] = !0, typeof console < "u" && console.warn && console.warn(e));
	};
})), Un = /* @__PURE__ */ o(((e, t) => {
	var n = En(), r = On(), i = In(), a = zn(), o = Vn(), s = Mn(), c = xn(), { isClean: l, my: u } = Sn(), d = Hn(), f = {
		atrule: "AtRule",
		comment: "Comment",
		decl: "Declaration",
		document: "Document",
		root: "Root",
		rule: "Rule"
	}, p = {
		AtRule: !0,
		AtRuleExit: !0,
		Comment: !0,
		CommentExit: !0,
		Declaration: !0,
		DeclarationExit: !0,
		Document: !0,
		DocumentExit: !0,
		Once: !0,
		OnceExit: !0,
		postcssPlugin: !0,
		prepare: !0,
		Root: !0,
		RootExit: !0,
		Rule: !0,
		RuleExit: !0
	}, m = {
		Once: !0,
		postcssPlugin: !0,
		prepare: !0
	}, h = 0;
	function g(e) {
		return typeof e == "object" && typeof e.then == "function";
	}
	function _(e) {
		let t = !1, n = f[e.type];
		return e.type === "decl" ? t = e.prop.toLowerCase() : e.type === "atrule" && (t = e.name.toLowerCase()), t && e.append ? [
			n,
			n + "-" + t,
			h,
			n + "Exit",
			n + "Exit-" + t
		] : t ? [
			n,
			n + "-" + t,
			n + "Exit",
			n + "Exit-" + t
		] : e.append ? [
			n,
			h,
			n + "Exit"
		] : [n, n + "Exit"];
	}
	function v(e) {
		let t;
		return t = e.type === "document" ? [
			"Document",
			h,
			"DocumentExit"
		] : e.type === "root" ? [
			"Root",
			h,
			"RootExit"
		] : _(e), {
			eventIndex: 0,
			events: t,
			iterator: 0,
			node: e,
			visitorIndex: 0,
			visitors: []
		};
	}
	function y(e) {
		let t = [e];
		for (; t.length > 0;) {
			let e = t.pop();
			if (e[l] = !1, e.nodes) for (let n of e.nodes) t.push(n);
		}
		return e;
	}
	var b = {}, x = class e {
		get content() {
			return this.stringify().content;
		}
		get css() {
			return this.stringify().css;
		}
		get map() {
			return this.stringify().map;
		}
		get messages() {
			return this.sync().messages;
		}
		get opts() {
			return this.result.opts;
		}
		get processor() {
			return this.result.processor;
		}
		get root() {
			return this.sync().root;
		}
		get [Symbol.toStringTag]() {
			return "LazyResult";
		}
		constructor(t, r, i) {
			this.stringified = !1, this.processed = !1;
			let s;
			if (typeof r == "object" && r && (r.type === "root" || r.type === "document")) s = y(r);
			else if (r instanceof e || r instanceof o) s = y(r.root), r.map && (i.map === void 0 && (i.map = {}), i.map.inline || (i.map.inline = !1), i.map.prev = r.map);
			else {
				let e = a;
				i.syntax && (e = i.syntax.parse), i.parser && (e = i.parser), e.parse && (e = e.parse);
				try {
					s = e(r, i);
				} catch (e) {
					this.processed = !0, this.error = e;
				}
				s && !s[u] &&
				/* c8 ignore next 2 */
				n.rebuild(s);
			}
			this.result = new o(t, s, i), this.helpers = {
				...b,
				postcss: b,
				result: this.result
			}, this.plugins = this.processor.plugins.map((e) => typeof e == "object" && e.prepare ? {
				...e,
				...e.prepare(this.result)
			} : e);
		}
		async() {
			return this.error ? Promise.reject(this.error) : this.processed ? Promise.resolve(this.result) : (this.processing ||= this.runAsync(), this.processing);
		}
		catch(e) {
			return this.async().catch(e);
		}
		finally(e) {
			return this.async().finally(e);
		}
		getAsyncError() {
			throw Error("Use process(css).then(cb) to work with async plugins");
		}
		handleError(e, t) {
			let n = this.result.lastPlugin;
			try {
				if (t && t.addToError(e), this.error = e, e.name === "CssSyntaxError" && !e.plugin) e.plugin = n.postcssPlugin, e.setMessage();
				else if (n.postcssVersion && process.env.NODE_ENV !== "production") {
					let e = n.postcssPlugin, t = n.postcssVersion, r = this.result.processor.version, i = t.split("."), a = r.split(".");
					(i[0] !== a[0] || parseInt(i[1]) > parseInt(a[1])) && console.error("Unknown error from PostCSS plugin. Your current PostCSS version is " + r + ", but " + e + " uses " + t + ". Perhaps this is the source of the error below.");
				}
			} catch (e) {
				/* c8 ignore next 3 */
				console && console.error && console.error(e);
			}
			return e;
		}
		prepareVisitors() {
			this.listeners = {};
			let e = (e, t, n) => {
				this.listeners[t] || (this.listeners[t] = []), this.listeners[t].push([e, n]);
			};
			for (let t of this.plugins) if (typeof t == "object") for (let n in t) {
				if (!p[n] && /^[A-Z]/.test(n)) throw Error(`Unknown event ${n} in ${t.postcssPlugin}. Try to update PostCSS (${this.processor.version} now).`);
				if (!m[n]) {
					if (typeof t[n] == "object") for (let r in t[n]) r === "*" ? e(t, n, t[n][r]) : e(t, n + "-" + r.toLowerCase(), t[n][r]);
					else typeof t[n] == "function" && e(t, n, t[n]);
				}
			}
			this.hasListener = Object.keys(this.listeners).length > 0;
		}
		async runAsync() {
			this.plugin = 0;
			for (let e = 0; e < this.plugins.length; e++) {
				let t = this.plugins[e], n = this.runOnRoot(t);
				if (g(n)) try {
					await n;
				} catch (e) {
					throw this.handleError(e);
				}
			}
			if (this.prepareVisitors(), this.hasListener) {
				let e = this.result.root;
				for (; !e[l];) {
					e[l] = !0;
					let t = [v(e)];
					for (; t.length > 0;) {
						let e = this.visitTick(t);
						if (g(e)) try {
							await e;
						} catch (e) {
							let n = t[t.length - 1].node;
							throw this.handleError(e, n);
						}
					}
				}
				if (this.listeners.OnceExit) for (let [t, n] of this.listeners.OnceExit) {
					this.result.lastPlugin = t;
					try {
						if (e.type === "document") {
							let t = e.nodes.map((e) => n(e, this.helpers));
							await Promise.all(t);
						} else await n(e, this.helpers);
					} catch (e) {
						throw this.handleError(e);
					}
				}
			}
			return this.processed = !0, this.stringify();
		}
		runOnRoot(e) {
			this.result.lastPlugin = e;
			try {
				if (typeof e == "object" && e.Once) {
					if (this.result.root.type === "document") {
						let t = this.result.root.nodes.map((t) => e.Once(t, this.helpers));
						return g(t[0]) ? Promise.all(t) : t;
					}
					return e.Once(this.result.root, this.helpers);
				}
				if (typeof e == "function") return e(this.result.root, this.result);
			} catch (e) {
				throw this.handleError(e);
			}
		}
		stringify() {
			if (this.error) throw this.error;
			if (this.stringified) return this.result;
			this.stringified = !0, this.sync();
			let e = this.result.opts, t = c;
			e.syntax && (t = e.syntax.stringify), e.stringifier && (t = e.stringifier), t.stringify && (t = t.stringify);
			let n = this.result.root.source;
			if (e.map === void 0 && !(n && n.input && n.input.map)) {
				let e = "";
				return t(this.result.root, (t) => {
					e += t;
				}), this.result.css = e, this.result;
			}
			let r = new i(t, this.result.root, this.result.opts).generate();
			return this.result.css = r[0], this.result.map = r[1], this.result;
		}
		sync() {
			if (this.error) throw this.error;
			if (this.processed) return this.result;
			if (this.processed = !0, this.processing) throw this.getAsyncError();
			for (let e of this.plugins) if (g(this.runOnRoot(e))) throw this.getAsyncError();
			if (this.prepareVisitors(), this.hasListener) {
				let e = this.result.root;
				for (; !e[l];) e[l] = !0, this.walkSync(e);
				if (this.listeners.OnceExit) {
					if (e.type === "document") for (let t of e.nodes) this.visitSync(this.listeners.OnceExit, t);
					else this.visitSync(this.listeners.OnceExit, e);
				}
			}
			return this.result;
		}
		then(e, t) {
			return process.env.NODE_ENV !== "production" && ("from" in this.opts || d("Without `from` option PostCSS could generate wrong source map and will not find Browserslist config. Set it to CSS file path or to `undefined` to prevent this warning.")), this.async().then(e, t);
		}
		toString() {
			return this.css;
		}
		visitSync(e, t) {
			for (let [n, r] of e) {
				this.result.lastPlugin = n;
				let e;
				try {
					e = r(t, this.helpers);
				} catch (e) {
					throw this.handleError(e, t.proxyOf);
				}
				if (t.type !== "root" && t.type !== "document" && !t.parent) return !0;
				if (g(e)) throw this.getAsyncError();
			}
		}
		visitTick(e) {
			let t = e[e.length - 1], { node: n, visitors: r } = t;
			if (n.type !== "root" && n.type !== "document" && !n.parent) {
				e.pop();
				return;
			}
			if (r.length > 0 && t.visitorIndex < r.length) {
				let [e, i] = r[t.visitorIndex];
				t.visitorIndex += 1, t.visitorIndex === r.length && (t.visitors = [], t.visitorIndex = 0), this.result.lastPlugin = e;
				try {
					return i(n.toProxy(), this.helpers);
				} catch (e) {
					throw this.handleError(e, n);
				}
			}
			if (t.iterator !== 0) {
				let r = t.iterator;
				t.descending && (t.descending = !1, n.indexes[r] += 1);
				let i;
				for (; i = n.nodes[n.indexes[r]];) {
					if (!i[l]) {
						i[l] = !0, t.descending = !0, e.push(v(i));
						return;
					}
					n.indexes[r] += 1;
				}
				t.iterator = 0, delete n.indexes[r];
			}
			let i = t.events;
			for (; t.eventIndex < i.length;) {
				let e = i[t.eventIndex];
				if (t.eventIndex += 1, e === h) {
					n.nodes && n.nodes.length && (n[l] = !0, t.iterator = n.getIterator());
					return;
				}
				if (this.listeners[e]) {
					t.visitors = this.listeners[e];
					return;
				}
			}
			e.pop();
		}
		walkSync(e) {
			e[l] = !0;
			let t = [{
				eventIndex: 0,
				events: _(e),
				iterator: 0,
				node: e
			}];
			for (; t.length > 0;) {
				let e = t[t.length - 1], n = e.node;
				if (e.iterator !== 0) {
					let r = e.iterator;
					e.descending && (e.descending = !1, n.indexes[r] += 1);
					let i, a = !1;
					for (; i = n.nodes[n.indexes[r]];) {
						if (!i[l]) {
							i[l] = !0, e.descending = !0, t.push({
								eventIndex: 0,
								events: _(i),
								iterator: 0,
								node: i
							}), a = !0;
							break;
						}
						n.indexes[r] += 1;
					}
					if (a) continue;
					e.iterator = 0, delete n.indexes[r];
				}
				if (e.eventIndex < e.events.length) {
					let r = e.events[e.eventIndex];
					if (e.eventIndex += 1, r === h) n.nodes && n.nodes.length && (e.iterator = n.getIterator());
					else {
						let e = this.listeners[r];
						e && this.visitSync(e, n.toProxy()) && t.pop();
					}
				} else t.pop();
			}
		}
		warnings() {
			return this.sync().warnings();
		}
	};
	x.registerPostcss = (e) => {
		b = e;
	}, t.exports = x, x.default = x, s.registerLazyResult(x), r.registerLazyResult(x);
})), Wn = /* @__PURE__ */ o(((e, t) => {
	var n = In(), r = zn(), i = Vn(), a = xn(), o = Hn(), s = class {
		get content() {
			return this.result.css;
		}
		get css() {
			return this.result.css;
		}
		get map() {
			return this.result.map;
		}
		get messages() {
			return [];
		}
		get opts() {
			return this.result.opts;
		}
		get processor() {
			return this.result.processor;
		}
		get root() {
			if (this._root) return this._root;
			let e, t = r;
			try {
				e = t(this._css, this._opts);
			} catch (e) {
				this.error = e;
			}
			if (this.error) throw this.error;
			return this._root = e, e;
		}
		get [Symbol.toStringTag]() {
			return "NoWorkResult";
		}
		constructor(e, t, r) {
			t = t.toString(), this.stringified = !1, this._processor = e, this._css = t, this._opts = r, this._map = void 0;
			let o = a;
			this.result = new i(this._processor, void 0, this._opts), this.result.css = t;
			let s = this;
			Object.defineProperty(this.result, "root", { get() {
				return s.root;
			} });
			let c = new n(o, void 0, this._opts, t);
			if (c.isMap()) {
				let [e, t] = c.generate();
				e && (this.result.css = e), t && (this.result.map = t);
			} else c.clearAnnotation(), this.result.css = c.css;
		}
		async() {
			return this.error ? Promise.reject(this.error) : Promise.resolve(this.result);
		}
		catch(e) {
			return this.async().catch(e);
		}
		finally(e) {
			return this.async().finally(e);
		}
		sync() {
			if (this.error) throw this.error;
			return this.result;
		}
		then(e, t) {
			return process.env.NODE_ENV !== "production" && ("from" in this._opts || o("Without `from` option PostCSS could generate wrong source map and will not find Browserslist config. Set it to CSS file path or to `undefined` to prevent this warning.")), this.async().then(e, t);
		}
		toString() {
			return this._css;
		}
		warnings() {
			return [];
		}
	};
	t.exports = s, s.default = s;
})), Gn = /* @__PURE__ */ o(((e, t) => {
	var n = On(), r = Un(), i = Wn(), a = Mn(), o = class {
		constructor(e = []) {
			this.version = "8.5.33", this.plugins = this.normalize(e);
		}
		normalize(e) {
			let t = [];
			for (let n of e) if (n.postcss === !0 ? n = n() : n.postcss && (n = n.postcss), typeof n == "object" && Array.isArray(n.plugins)) t = t.concat(n.plugins);
			else if (typeof n == "object" && n.postcssPlugin) t.push(n);
			else if (typeof n == "function") t.push(n);
			else if (typeof n == "object" && (n.parse || n.stringify)) {
				if (process.env.NODE_ENV !== "production") throw Error("PostCSS syntaxes cannot be used as plugins. Instead, please use one of the syntax/parser/stringifier options as outlined in your PostCSS runner documentation.");
			} else throw Error(n + " is not a PostCSS plugin");
			return t;
		}
		process(e, t = {}) {
			return !this.plugins.length && !t.parser && !t.stringifier && !t.syntax ? new i(this, e, t) : new r(this, e, t);
		}
		use(e) {
			return this.plugins = this.plugins.concat(this.normalize([e])), this;
		}
	};
	t.exports = o, o.default = o, a.registerProcessor(o), n.registerProcessor(o);
})), Kn = /* @__PURE__ */ o(((e, t) => {
	var n = Dn(), r = wn(), i = En(), a = yn(), o = Tn(), s = On(), c = Fn(), l = jn(), u = Un(), d = Nn(), f = Cn(), p = zn(), m = Gn(), h = Vn(), g = Mn(), _ = Pn(), v = xn(), y = Bn();
	function b(...e) {
		return e.length === 1 && Array.isArray(e[0]) && (e = e[0]), new m(e);
	}
	b.plugin = function(e, t) {
		let n = !1;
		function r(...r) {
			console && console.warn && !n && (n = !0, console.warn(e + ": postcss.plugin was deprecated. Migration guide:\nhttps://evilmartians.com/chronicles/postcss-8-plugin-migration"), process.env.LANG && process.env.LANG.startsWith("zh") &&
			/* c8 ignore next 7 */
			console.warn(e + ": 里面 postcss.plugin 被弃用. 迁移指南:\nhttps://www.w3ctech.com/topic/2226"));
			let i = t(...r);
			return i.postcssPlugin = e, i.postcssVersion = new m().version, i;
		}
		let i;
		return Object.defineProperty(r, "postcss", { get() {
			return i ||= r(), i;
		} }), r.process = function(e, t, n) {
			return b([r(n)]).process(e, t);
		}, r;
	}, b.stringify = v, b.parse = p, b.fromJSON = c, b.list = d, b.comment = (e) => new r(e), b.atRule = (e) => new n(e), b.decl = (e) => new o(e), b.rule = (e) => new _(e), b.root = (e) => new g(e), b.document = (e) => new s(e), b.CssSyntaxError = a, b.Declaration = o, b.Container = i, b.Processor = m, b.Document = s, b.Comment = r, b.Warning = y, b.AtRule = n, b.Result = h, b.Input = l, b.Rule = _, b.Root = g, b.Node = f, u.registerPostcss(b), t.exports = b, b.default = b;
})), P = /* @__PURE__ */ l(Kn(), 1), qn = P.default;
P.default.stringify, P.default.fromJSON, P.default.plugin, P.default.parse, P.default.list, P.default.document, P.default.comment, P.default.atRule, P.default.rule, P.default.decl, P.default.root, P.default.CssSyntaxError, P.default.Declaration, P.default.Container, P.default.Processor, P.default.Document, P.default.Comment, P.default.Warning, P.default.AtRule, P.default.Result, P.default.Input, P.default.Rule, P.default.Root, P.default.Node;
// ../packages/core/dist/index.mjs
function Jn(e) {
	let t = u.as(`^${Ye}`, "u"), n = u.as(`${Ze}$`, "u"), r = u.as(`^${A}(${T}+)$`, "u");
	return e.trim().replace(t, "").replace(n, "").trim().match(r)?.[1];
}
function Yn(e, t) {
	return e !== void 0 && (e === t || t.startsWith(`${e}${j}`));
}
function Xn(e) {
	let t = u.as(`^(?:&|${k}scope)`, "u"), n = e.replace(_(_e), "").trim();
	if (!t.test(n)) return !1;
	let r = n.replace(t, "");
	return !$n.test(r);
}
function Zn(e) {
	let t = u.as("&", "gu"), n = u.as(`${k}scope${O}`, "gu");
	return e.replace(t, "").replace(n, "");
}
var Qn = u.as(`^${A}${Ae}$`, "u"), $n = u.as(String.raw`[\s${ve}+${pe}]`, "u"), er = /* @__PURE__ */ new Set([
	"component",
	"name",
	"utility",
	"rule",
	"declaration",
	"layout"
]);
function tr(e) {
	if (e === "name" || e === "rule") return "component";
	if (e === "component" || e === "utility" || e === "declaration" || e === "layout") return e;
}
var nr = String.raw`${rt}\s*(aria-${T}+|data-state)\s*${We}\s*(${ct}(?:[^${ct}\\]|\\.)*${ct}|${st}(?:[^${st}\\]|\\.)*${st}|${T}+)\s*${at}`, rr = (e) => {
	let t = u.as(`^[${ct}${st}]|[${ct}${st}]$`, "gu");
	return e.trim().replace(t, "");
}, ir = (e) => [...new Set([...e].map((e) => e.toLowerCase()))].toSorted((e, t) => e.localeCompare(t));
function ar(e, t) {
	let n = u.as(`^${ye}$`, "u"), r = u.as(String.raw`^${k}\s*(${T}+)$`, "u"), i = u.as(`^(${T}+)(?:${k}(${T}+))?$`, "u"), a = u.as(String.raw`^${Ye}\s*(${Le})\s*${Ze}$`, "u"), o = u.as(String.raw`^(${T}+)\s+${Ye}\s*(${Le})\s*${Ze}$`, "u"), s = Mt(t);
	if (e.includes(Ge)) {
		if (s.params.trim()) return;
		let [t, r] = e.split(Ge, 2);
		return !n.test(t) || !r || !n.test(r) ? void 0 : {
			selector: `${qe}${t}${Ge}${r}`,
			cardinality: s.cardinality
		};
	}
	if (!n.test(e)) return;
	let c = s.params;
	if (er.has(e)) {
		let t = c.match(o);
		if (t) {
			let n = tr(e);
			return n ? {
				selector: `${qe}${n} ${t[1]} ${Xe}${t[2]}${Qe}`,
				cardinality: s.cardinality
			} : void 0;
		}
		let n = c.match(i);
		if (!n) return;
		let r = tr(e);
		return r ? {
			selector: `${qe}${r} ${n[1]}${n[2] ? `${Ge}${n[2]}` : ""}`,
			cardinality: s.cardinality
		} : void 0;
	}
	if (!c) return {
		selector: `${qe}${e}`,
		cardinality: s.cardinality
	};
	let l = c.match(a);
	if (l) return {
		selector: `${qe}${e} ${Xe}${l[1]}${Qe}`,
		cardinality: s.cardinality
	};
	let d = c.match(r);
	if (d) return {
		selector: `${qe}${e}${Ge}${d[1]}`,
		cardinality: s.cardinality
	};
}
function or(e) {
	let t = u.as(String.raw`${k}is${Ye}\s*([^,${Ze}]+?)\s*${Ze}`, "u"), n = [];
	for (let r of e) {
		if (r.type === "atrule" && r.name === "scope") {
			n.push({
				selector: "",
				scope: r.params.trim(),
				children: or(r.nodes ?? [])
			});
			continue;
		}
		if (r.type === "atrule") {
			let e = ar(r.name, r.params);
			if (!e) continue;
			n.push({
				selector: e.selector,
				cardinality: e.cardinality,
				children: or(r.nodes ?? [])
			});
			continue;
		}
		if (r.type !== "rule") continue;
		let e = r.selector.trim(), i = e.match(t), a = i ? e.replace(t, "").trim() : e, o = a.match(Dt), s = {
			selector: o ? a.slice(0, o.index).trim() : a,
			children: or(r.nodes ?? [])
		};
		o?.groups && (s.cardinality = jt(o.groups)), i && (s.colocated = i[1].trim()), n.push(s);
	}
	return n;
}
function sr(e) {
	let t = e.trim().toLowerCase();
	if (!t) return;
	if (t === D || t === "any") return { kind: "any" };
	let n = p[t];
	if (n) return {
		kind: "group",
		alias: t,
		members: n
	};
	let r = u.as(`^${Me}$`, "u"), i = t.match(r);
	if (i) return {
		kind: "tag",
		name: i[1]
	};
}
function cr(e) {
	if (!e?.length) return {
		any: !0,
		allowed: [],
		include: [],
		exclude: [],
		groups: [],
		excludedGroups: []
	};
	let t = !1, n = /* @__PURE__ */ new Set(), r = /* @__PURE__ */ new Set(), i = /* @__PURE__ */ new Set(), a = /* @__PURE__ */ new Set();
	for (let o of e) for (let e of o.split(",")) {
		let o = e.trim();
		if (!o) continue;
		let s = o.startsWith("!"), c = sr(s ? o.slice(1) : o);
		if (c) {
			if (c.kind === "any") s || (t = !0);
			else if (c.kind === "group") {
				if (s) {
					a.add(c.alias);
					for (let e of c.members) r.add(e);
				} else {
					i.add(c.alias);
					for (let e of c.members) n.add(e);
				}
			} else s ? r.add(c.name) : n.add(c.name);
		}
	}
	let o = new Set(t ? m : n);
	for (let e of r) o.delete(e);
	return {
		any: t,
		allowed: ir(o),
		include: ir(n),
		exclude: ir(r),
		groups: ir(i),
		excludedGroups: ir(a)
	};
}
function lr(e) {
	let t = {};
	for (let [n, r] of e) n && (t[n] = cr(r));
	return {
		default: cr(e.get("")),
		profiles: t
	};
}
function ur(e) {
	let t = u.as(`^${M}${ie}`, "u"), n = u.as(String.raw`^(${oe}+)${A}\s*([\s\S]*)$`, "u"), r = /* @__PURE__ */ new Map(), i;
	for (let a of e.split("\n")) {
		let e = a.trim();
		if (!e) continue;
		if (t.exec(e) !== null) break;
		let o = e.match(n);
		o ? (i = Number.parseInt(o[1], 10), r.set(i, o[2].trim())) : i !== void 0 && r.set(i, `${r.get(i) ?? ""}\n${e}`.trim());
	}
	return r;
}
function dr(e) {
	let t = u.as(String.raw`${M}ref\s+(${oe}+)${A}?\s*([^\n]*)`, "gu"), n = [], r = /* @__PURE__ */ new Map();
	for (let i of e.matchAll(t)) {
		let e = Number.parseInt(i[1], 10);
		n.push(e);
		let t = i[2].trim();
		t && r.set(e, t);
	}
	return {
		refs: n,
		annotations: r
	};
}
function fr(e) {
	let t = u.as(`^${M}(annotations|rule)${O}`, "u"), n = Ht(e), r = n.split("\n"), i = r.find((e) => e.trim().length > 0)?.trim() ?? "", { refs: a, annotations: o } = dr(n);
	if (!t.test(i)) return {
		annotations: o,
		refs: a
	};
	let s = ur(r.slice(1).join("\n"));
	for (let [e, t] of o) s.has(e) || s.set(e, t);
	return {
		annotations: s,
		refs: a
	};
}
function pr(e, t) {
	e.conditions.some((e) => e.type === t.type && e.query === t.query) || e.conditions.push(t);
}
function mr(e, t) {
	let n = u.as(`^(${Le})`, "u"), r = u.as(`${Ye}([^${Ze}]*)${Ze}`, "u"), i = u.as(`(${Le})`, "gu"), a = u.as(String.raw`${O}returns${O}\s+(.+)$`, "iu"), o = e.params.trim(), s = o.match(n);
	if (!s) return;
	let c = o.match(r), l = c ? [...c[1].matchAll(i)].map((e) => e[1]) : [], d = o.match(a)?.[1]?.trim();
	if (!d) {
		let t = e.nodes?.find((e) => e.type === "decl" && e.prop === "result");
		t && "value" in t && (d = t.value.trim());
	}
	t.functions.set(s[1], {
		name: s[1],
		parameters: l,
		result: d
	});
}
function hr(e, t, n, r, i, a, o, s, c = !0) {
	let l = u.as(String.raw`var${Ye}\s*(${lt})`, "gu"), d = u.as(String.raw`${M}deprecated.*?use\s+(${A}${T}+|${rt}[^${at}]*${at})`, "u"), f = u.as(String.raw`(^|\s)${M}todo${O}`, "u"), p = u.as(String.raw`^${M}todo${O}[${Ge}\s]*`, "u"), m = u.as(String.raw`^\s*cssdoc${E}`, "u"), h = u.as(String.raw`\s+`, "gu"), g = u.as("^true$", "iu"), v = _(Te), y = u.as(nr, "gu"), b = _(Ee), x = _(De), S = u.as(String.raw`([^\s${ve}${pe}+]+)\s*$`, "u"), ee = _(je), te, C;
	for (let u of e) if (u.type === "comment") {
		let e = fr(u.text);
		for (let [n, r] of e.annotations) t.annotations.set(n, r);
		for (let n of e.refs) t.refs.push(n);
		let r = u.text.match(d);
		if (r) te = n.normalizeMember(r[1]);
		else if (f.test(u.text)) {
			let e = Ht(u.text).replace(p, "").trim();
			e && t.todos.push(e);
		} else if (!m.test(u.text) && o !== "ignore") {
			let e = Ht(u.text).replace(h, " ").trim();
			e && (C = e);
		}
	} else if (u.type === "decl") for (let e of u.value.matchAll(l)) t.consumed.add(e[1]);
	else if (u.type === "atrule") {
		if (u.name === "property") {
			let e = u.params.trim(), n = (e) => {
				let t = u.nodes?.find((t) => t.type === "decl" && t.prop === e);
				return t && "value" in t ? t.value : void 0;
			}, r = n("inherits"), i = n("initial-value"), a = n("syntax");
			t.declared.set(e, {
				name: e,
				syntax: a === void 0 ? void 0 : rr(a),
				inherits: r === void 0 ? void 0 : g.test(r.trim()),
				defaultValue: i === void 0 ? void 0 : i.trim()
			});
		} else if (u.name === "function") mr(u, t);
		else if (u.name === "keyframes") {
			let e = u.params.trim();
			e && t.animations.set(e, { name: e });
		} else if (u.name === "layer") for (let e of u.params.split(",")) {
			let n = e.trim();
			n && t.layers.set(n, { name: n });
		}
		else if (u.name === "container") {
			let e = u.params.trim(), n, r = e;
			if (e && !e.startsWith(Xe)) {
				let t = e.indexOf(" ");
				t > 0 && (n = e.slice(0, t), r = e.slice(t + 1).trim());
			}
			pr(t, {
				type: "container",
				query: r,
				containerName: n
			});
		} else u.name === "supports" ? pr(t, {
			type: "supports",
			query: u.params.trim()
		}) : u.name === "media" && pr(t, {
			type: "media",
			query: u.params.trim()
		});
		u.nodes && hr(u.nodes, t, n, r, i, a || u.name === "scope", o, u.name === "scope" ? c && Yn(Jn(u.params), r) ? r : void 0 : s, c);
	} else if (u.type === "rule") {
		let e = s === r;
		for (let o of u.selector.split(",")) {
			for (let e of o.matchAll(v)) t.states.has(e[1]) || t.states.set(e[1], {
				name: e[1],
				kind: "custom"
			});
			for (let e of n.pseudoStatesIn(o)) t.states.has(e.name) || t.states.set(e.name, {
				name: e.name,
				kind: "pseudo-class"
			});
			for (let e of o.matchAll(y)) {
				let n = `${it}${e[1]}${We}${e[2]}${ot}`, r = `${e[1]}${We}${rr(e[2])}`;
				t.states.has(r) || t.states.set(r, {
					name: r,
					kind: "attribute",
					selector: n
				});
			}
			for (let e of o.matchAll(b)) t.shadowParts.has(e[1]) || t.shadowParts.set(e[1], { name: e[1] });
			for (let e of n.pseudoElementsIn(o)) t.pseudoElements.has(e.name) || t.pseudoElements.set(e.name, {
				name: e.name,
				description: C
			});
			let s = o.replace(x, ""), c = e ? s : Zn(s), l = n.modifiersIn(c, r), u = new Set(l.map((e) => e.name));
			for (let e of l) {
				let n = t.modifiers.get(e.name) ?? {
					name: e.name,
					prop: e.prop,
					value: e.value,
					...e.pattern ? { pattern: !0 } : {}
				};
				te && (n.deprecated = { canonical: te }), C && !n.description && (n.description = C), t.modifiers.set(e.name, n);
			}
			for (let e of n.elementsIn(s, r)) {
				let n = t.parts.get(e.name) ?? { name: e.name };
				C && !n.description && (n.description = C);
				for (let t of e.modifiers) n.modifiers ??= [], n.modifiers.some((e) => e.name === t.name) || n.modifiers.push({
					name: t.name,
					prop: t.prop,
					value: t.value
				});
				t.parts.set(e.name, n);
			}
			for (let e of n.statesIn(c, r)) t.states.has(e.name) || t.states.set(e.name, {
				name: e.name,
				kind: "class"
			});
			if (a) {
				let e = s.match(S)?.[1] ?? s;
				for (let n of e.matchAll(ee)) {
					let e = n[1];
					u.has(e) || e !== r && (i && e.startsWith(i) || t.parts.has(e) || t.parts.set(e, {
						name: e,
						description: C
					}));
				}
			}
		}
		for (let e of u.nodes ?? []) if (e.type === "decl") for (let n of e.value.matchAll(l)) t.consumed.add(n[1]);
		if (u.nodes) {
			let l = e && u.selector.split(",").every((e) => Xn(e)) ? s : void 0;
			hr(u.nodes, t, n, r, i, a, o, l, c);
		}
		te = void 0, C = void 0;
	}
}
var F = (e, t) => e.name.localeCompare(t.name);
function gr(e, t, n) {
	return e === "ignore" ? t : t ? n ? e === "replace" ? n : e === "prepend" ? `${n}\n\n${t}` : `${t}\n\n${n}` : t : n;
}
function _r(e, t, n, r, i, a) {
	let o = u.as(`^${nr}$`, "u"), s = u.as(`^${A}`, "u"), c = t.className ?? "";
	if ((!c || Qn.test(c)) && !c) {
		let t = n.filter((e) => e.type === "rule").map((e) => e.selector.trim()).filter((e) => Qn.test(e)), r = b(e), i = u.as(`(?:^|${E})${r}$`, "u"), a = u.as(`${r}$`, "u");
		c = t.find((e) => i.test(e.slice(1))) ?? t.filter((e) => a.test(e.slice(1))).toSorted((e, t) => e.length - t.length)[0] ?? t[0] ?? "";
	}
	c ||= `${j}${e}`;
	let l = {
		className: c,
		modifiers: /* @__PURE__ */ new Map(),
		parts: /* @__PURE__ */ new Map(),
		shadowParts: /* @__PURE__ */ new Map(),
		pseudoElements: /* @__PURE__ */ new Map(),
		states: /* @__PURE__ */ new Map(),
		consumed: /* @__PURE__ */ new Set(),
		declared: /* @__PURE__ */ new Map(),
		functions: /* @__PURE__ */ new Map(),
		animations: /* @__PURE__ */ new Map(),
		layers: /* @__PURE__ */ new Map(),
		conditions: [],
		todos: [],
		annotations: /* @__PURE__ */ new Map(),
		refs: []
	};
	hr(n, l, r, c.replace(s, ""), c.endsWith(e) ? c.slice(1, c.length - e.length) : "", !1, i, void 0, !t.fullSelector || !$n.test(t.fullSelector));
	for (let [e, n] of t.modifiers) {
		let a = l.modifiers.get(e), o = (e, t) => {
			let n = u.as(`^${rt}`, "u"), r = u.as(`${at}$`, "u"), i = u.as(String.raw`${$e}${M}link\s+(${He})\s*${tt}`, "u"), a = u.as(String.raw`${$e}${M}link\s+[^${tt}]*${tt}`, "u"), o = u.as(`^(${He})(.*)$`, "u"), c = e.trim(), l = (e) => e.replace(s, "").replace(n, "").replace(r, ""), d = c.match(i);
			if (d) return {
				canonical: l(d[1]),
				note: c.replace(a, "").trim() || void 0
			};
			if (t) {
				let e = c.match(o);
				if (e) return {
					canonical: l(e[1]),
					note: e[2].trim() || void 0
				};
			}
			return { note: c || void 0 };
		}, c = u.as(String.raw`^(?:[${E}—]\s*)?${M}deprecated${O}\s*([\s\S]*)$`, "u"), d = u.as(String.raw`^(?:[${E}—]\s*)?${M}alias${O}\s*([\s\S]*)$`, "u"), f = n.description?.match(c), p = n.description?.match(d), m = f ? o(f[1], !1) : void 0, h = p ? o(p[1], !0) : void 0, g = f || p ? void 0 : n.description, _ = n.deprecated || n.deprecatedCanonical || n.deprecatedFlag || f ? {
			...n.deprecated ? { note: n.deprecated } : {},
			...n.deprecatedCanonical ? { canonical: n.deprecatedCanonical } : {},
			...m?.note ? { note: m.note } : {},
			...m?.canonical ? { canonical: m.canonical } : {}
		} : void 0, v = n.alias || n.aliasCanonical || p ? {
			...n.alias ? { note: n.alias } : {},
			...n.aliasCanonical ? { canonical: n.aliasCanonical } : {},
			...h?.note ? { note: h.note } : {},
			...h?.canonical ? { canonical: h.canonical } : {}
		} : void 0;
		if (a) a.description = gr(i, g, a.description), _ && (a.deprecated = {
			...a.deprecated,
			..._
		}), v && (a.alias = {
			...a.alias,
			...v
		}), n.interaction && (a.interaction = !0), n.global && (a.global = !0), n.affects && (a.affects = [...a.affects ?? [], ...n.affects]);
		else {
			let { prop: i, value: a } = r.analyze(e), o = t.modifierSelectors.get(e);
			l.modifiers.set(e, {
				name: e,
				prop: i,
				value: a,
				...e.includes(D) ? { pattern: !0 } : {},
				description: g,
				deprecated: _,
				alias: v,
				...o ? { selector: o } : {},
				...n.interaction ? { interaction: !0 } : {},
				...n.global ? { global: !0 } : {},
				...n.affects ? { affects: n.affects } : {}
			});
		}
	}
	for (let [e, n] of t.parts) {
		let r = l.parts.get(e), a = t.partSelectors.get(e);
		r ? (r.description = gr(i, n || void 0, r.description), a && !r.selector && (r.selector = a)) : l.parts.set(e, {
			name: e,
			description: n,
			...a ? { selector: a } : {}
		});
	}
	for (let [e, n] of t.cssParts) {
		let t = l.shadowParts.get(e);
		t ? t.description = n || t.description : l.shadowParts.set(e, {
			name: e,
			description: n || void 0
		});
	}
	for (let [e, n] of t.pseudoElements) {
		let t = l.pseudoElements.get(e);
		t ? t.description = gr(i, n || void 0, t.description) : l.pseudoElements.set(e, {
			name: e,
			description: n || void 0
		});
	}
	for (let [e, n] of t.cssStates) {
		let t = e.startsWith(Ge), r = e.match(o), i = t ? e.slice(1) : r ? `${r[1]}${We}${rr(r[2])}` : e, a = l.states.get(i);
		a ? a.description = n || a.description : l.states.set(i, {
			name: i,
			kind: t ? "pseudo-class" : r ? "attribute" : "custom",
			description: n || void 0,
			...r ? { selector: `${it}${r[1]}${We}${r[2]}${ot}` } : {}
		});
	}
	for (let e of t.cssProperties) {
		let t = l.declared.get(e.name);
		l.declared.set(e.name, {
			name: e.name,
			syntax: e.syntax ?? t?.syntax,
			inherits: t?.inherits,
			defaultValue: e.defaultValue ?? t?.defaultValue,
			description: e.description ?? t?.description
		});
	}
	for (let [e, n] of t.functions) {
		let t = l.functions.get(e);
		t ? t.description = n || t.description : l.functions.set(e, {
			name: e,
			parameters: [],
			description: n || void 0
		});
	}
	for (let [e, n] of t.animations) {
		let t = l.animations.get(e);
		t ? t.description = n || t.description : l.animations.set(e, {
			name: e,
			description: n || void 0
		});
	}
	for (let [e, n] of t.layers) {
		let t = l.layers.get(e);
		t ? t.description = n || t.description : l.layers.set(e, {
			name: e,
			description: n || void 0
		});
	}
	for (let e of t.conditions) {
		let t = l.conditions.find((t) => t.type === e.type && t.query === e.query);
		t ? t.description = e.description || t.description : l.conditions.push({
			type: e.type,
			query: e.query,
			description: e.description
		});
	}
	let d = [...l.modifiers.values()].toSorted((e, t) => e.prop.localeCompare(t.prop) || (e.value ?? "").localeCompare(t.value ?? "")), f = /* @__PURE__ */ new Map();
	for (let e of l.consumed) f.set(e, { name: e });
	for (let [e, n] of t.tokens) {
		let t = f.get(e);
		t ? t.description = n || t.description : f.set(e, {
			name: e,
			description: n || void 0
		});
	}
	let p = t.structure ?? ((t.kind ?? "component") === "layout" ? (() => {
		let e = or(n);
		return e.length === 1 ? e : void 0;
	})() : void 0);
	if (t.wrappers.size && p?.length) {
		let e = (n) => {
			for (let r of n) {
				let n = Rt(r.selector), i = t.wrappers.get(n) ?? (() => {
					for (let [e, n] of t.wrapperSelectors) if (n === r.selector) return t.wrappers.get(e);
				})();
				i && (r.description = i), e(r.children);
				for (let t of r.variants ?? []) e(t.nodes);
			}
		};
		e(p);
		for (let n of t.structureVariants ?? []) n.nodes !== p && e(n.nodes);
	}
	let m = [
		...t.decorators.isReadonly ? ["readonly"] : [],
		...t.decorators.preventExtensions ? ["preventExtensions"] : [],
		...t.decorators.sealed ? ["sealed"] : [],
		...t.decorators.frozen ? ["frozen"] : []
	], h = lr(t.elements), g = /* @__PURE__ */ new Map();
	for (let e of t.members ?? []) g.has(e) || g.set(e, {
		name: e,
		private: !1
	});
	for (let e of t.memberEntries) {
		let t = g.get(e.name);
		t ? t.private = t.private || e.private : g.set(e.name, { ...e });
	}
	let _ = [...g.values()], v = _.map((e) => e.name);
	return {
		name: e,
		kind: t.kind ?? "component",
		className: c,
		summary: t.summary,
		remarks: t.remarks,
		privateRemarks: t.privateRemarks,
		releaseStage: t.releaseStage,
		visibility: t.visibility,
		since: t.since,
		group: t.group,
		accessibility: t.accessibility,
		modifiers: d,
		parts: [...l.parts.values()].toSorted(F).map((e) => e.modifiers ? {
			...e,
			modifiers: [...e.modifiers].toSorted(F)
		} : e),
		shadowParts: [...l.shadowParts.values()].toSorted(F),
		pseudoElements: [...l.pseudoElements.values()].toSorted(F),
		states: [...l.states.values()].toSorted(F),
		slots: [...t.slots].map(([e, t]) => ({
			name: e,
			description: t || void 0
		})).toSorted(F),
		todos: [...t.todos, ...l.todos],
		cssPropertiesConsumed: [...f.values()].toSorted(F),
		cssPropertiesDeclared: [...l.declared.values()].toSorted(F),
		functions: [...l.functions.values()].toSorted(F),
		animations: [...l.animations.values()].toSorted(F),
		layers: [...l.layers.values()].toSorted(F),
		conditions: l.conditions,
		examples: t.examples,
		...t.exampleLabels ? { exampleLabels: t.exampleLabels } : {},
		structure: p,
		structureVariants: t.structureVariants,
		structureDescription: t.structureDescription,
		demo: t.demo,
		deprecated: t.deprecated,
		see: t.see,
		usage: t.usage,
		annotations: [...t.annotations, ...l.annotations].map(([e, t]) => ({
			ref: e,
			text: t
		})),
		refs: [...t.refs, ...l.refs],
		decorators: m,
		compat: t.compat,
		related: t.related,
		...t.memberOf ? { memberOf: t.memberOf } : {},
		...v.length ? { members: v } : {},
		..._.length ? { memberDeclarations: _ } : {},
		elements: h,
		global: t.global,
		...a ? { source: a } : {},
		...t.customBlocks.size > 0 ? { customBlocks: Object.fromEntries(t.customBlocks) } : {}
	};
}
function vr(e, t) {
	let n = e.source?.start?.offset;
	return n === void 0 ? e.text.startsWith(D) : t.startsWith("/**", n);
}
function yr(e, t = {}) {
	let n = t.configuration ?? new Et(), r = new xt(_t(t.modifierConvention ?? n.modifierConvention)), i = t.isRecordBoundary ?? ((e) => Kt(e, n)), a = t.parse ?? qn.parse, o = a(e), s = [], c = null;
	for (let r of o.nodes) {
		if (r.type === "comment" && vr(r, e)) {
			let e = i(r.text);
			if (e) {
				let i = r.source?.start, o = t.fileName || i ? {
					file: t.fileName,
					line: i?.line,
					column: i?.column
				} : void 0;
				c = {
					name: e,
					doc: Wt(r.text, n, a),
					nodes: [],
					source: o
				}, s.push(c);
				continue;
			}
		}
		c && c.nodes.push(r);
	}
	return s.map((e) => _r(e.name, e.doc, e.nodes, r, n.inlineComments, e.source));
}
u.as(String.raw`^(${lt})${me}+(.+)$`, "u");
// ../node_modules/.pnpm/postcss-scss@4.0.9_postcss@8.5.33/node_modules/postcss-scss/lib/scss-stringifier.js
var br = /* @__PURE__ */ o(((e, t) => {
	var n = bn();
	t.exports = class extends n {
		comment(e) {
			let t = this.raw(e, "left", "commentLeft"), n = this.raw(e, "right", "commentRight");
			if (e.raws.inline) {
				let r = e.raws.text || e.text;
				this.builder("//" + t + r + n, e);
			} else this.builder("/*" + t + e.text + n + "*/", e);
		}
		decl(e, t) {
			if (!e.isNested) super.decl(e, t);
			else {
				let t = this.raw(e, "between", "colon"), n = e.prop + t + this.rawValue(e, "value");
				e.important && (n += e.raws.important || " !important"), this.builder(n + "{", e, "start");
				let r;
				e.nodes && e.nodes.length ? (this.body(e), r = this.raw(e, "after")) : r = this.raw(e, "after", "emptyBody"), r && this.builder(r), this.builder("}", e, "end");
			}
		}
		rawValue(e, t) {
			let n = e[t], r = e.raws[t];
			return r && r.value === n ? r.scss ? r.scss : r.raw : n;
		}
	};
})), xr = /* @__PURE__ */ o(((e, t) => {
	var n = br();
	t.exports = function(e, t) {
		new n(t).stringify(e);
	};
})), Sr = /* @__PURE__ */ o(((e, t) => {
	var { Container: n } = Kn();
	t.exports = class extends n {
		constructor(e) {
			super(e), this.type = "decl", this.isNested = !0, this.nodes ||= [];
		}
	};
})), Cr = /* @__PURE__ */ o(((e, t) => {
	var n = /[\t\n\f\r "#'()/;[\\\]{}]/g, r = /[,\t\n\f\r !"#'():;@[\\\]{}]|\/(?=\*)/g, i = /.[\r\n"'(/\\]/, a = /[\da-f]/i, o = /[\n\f\r]/g;
	t.exports = function(e, t = {}) {
		let s = e.css.valueOf(), c = t.ignoreErrors, l, u, d, f, p, m, h, g, _, v = s.length, y = 0, b = [], x = [], S;
		function ee() {
			return y;
		}
		function te(t) {
			throw e.error("Unclosed " + t, y);
		}
		function C() {
			return x.length === 0 && y >= v;
		}
		function ne() {
			let e = 1, t = !1, n = !1;
			for (; e > 0;) u += 1, s.length <= u && te("interpolation"), l = s.charCodeAt(u), g = s.charCodeAt(u + 1), t ? !n && l === t ? (t = !1, n = !1) : l === 92 ? n = !n : n &&= !1 : l === 39 || l === 34 ? t = l : l === 125 ? --e : l === 35 && g === 123 && (e += 1);
		}
		function re(e) {
			if (x.length) return x.pop();
			if (y >= v) return;
			let t = e ? e.ignoreUnclosed : !1;
			switch (l = s.charCodeAt(y), l) {
				case 10:
				case 32:
				case 9:
				case 13:
				case 12:
					u = y;
					do
						u += 1, l = s.charCodeAt(u);
					while (l === 32 || l === 10 || l === 9 || l === 13 || l === 12);
					_ = ["space", s.slice(y, u)], y = u - 1;
					break;
				case 91:
				case 93:
				case 123:
				case 125:
				case 58:
				case 59:
				case 41: {
					let e = String.fromCharCode(l);
					_ = [
						e,
						e,
						y
					];
					break;
				}
				case 44:
					_ = [
						"word",
						",",
						y,
						y + 1
					];
					break;
				case 40:
					if (h = b.length ? b.pop()[1] : "", g = s.charCodeAt(y + 1), h === "url" && g !== 39 && g !== 34) {
						for (S = 1, m = !1, u = y + 1; u <= s.length - 1;) {
							if (g = s.charCodeAt(u), g === 92) m = !m;
							else if (g === 40) S += 1;
							else if (g === 41 && (--S, S === 0)) break;
							u += 1;
						}
						f = s.slice(y, u + 1), _ = [
							"brackets",
							f,
							y,
							u
						], y = u;
					} else u = s.indexOf(")", y + 1), f = s.slice(y, u + 1), u === -1 || i.test(f) ? _ = [
						"(",
						"(",
						y
					] : (_ = [
						"brackets",
						f,
						y,
						u
					], y = u);
					break;
				case 39:
				case 34:
					for (d = l, u = y, m = !1; u < v && (u++, u === v && te("string"), l = s.charCodeAt(u), g = s.charCodeAt(u + 1), m || l !== d);) l === 92 ? m = !m : m ? m = !1 : l === 35 && g === 123 && ne();
					_ = [
						"string",
						s.slice(y, u + 1),
						y,
						u
					], y = u;
					break;
				case 64:
					n.lastIndex = y + 1, n.test(s), u = n.lastIndex === 0 ? s.length - 1 : n.lastIndex - 2, _ = [
						"at-word",
						s.slice(y, u + 1),
						y,
						u
					], y = u;
					break;
				case 92:
					for (u = y, p = !0; s.charCodeAt(u + 1) === 92;) u += 1, p = !p;
					if (l = s.charCodeAt(u + 1), p && l !== 47 && l !== 32 && l !== 10 && l !== 9 && l !== 13 && l !== 12 && (u += 1, a.test(s.charAt(u)))) {
						for (; a.test(s.charAt(u + 1));) u += 1;
						s.charCodeAt(u + 1) === 32 && (u += 1);
					}
					_ = [
						"word",
						s.slice(y, u + 1),
						y,
						u
					], y = u;
					break;
				default: g = s.charCodeAt(y + 1), l === 35 && g === 123 ? (u = y, ne(), f = s.slice(y, u + 1), _ = [
					"word",
					f,
					y,
					u
				], y = u) : l === 47 && g === 42 ? (u = s.indexOf("*/", y + 2) + 1, u === 0 && (c || t ? u = s.length : te("comment")), _ = [
					"comment",
					s.slice(y, u + 1),
					y,
					u
				], y = u) : l === 47 && g === 47 ? (o.lastIndex = y + 1, o.test(s), u = o.lastIndex === 0 ? s.length - 1 : o.lastIndex - 2, f = s.slice(y, u + 1), _ = [
					"comment",
					f,
					y,
					u,
					"inline"
				], y = u) : (r.lastIndex = y + 1, r.test(s), u = r.lastIndex === 0 ? s.length - 1 : r.lastIndex - 2, _ = [
					"word",
					s.slice(y, u + 1),
					y,
					u
				], b.push(_), y = u);
			}
			return y++, _;
		}
		function w(e) {
			x.push(e);
		}
		return {
			back: w,
			endOfFile: C,
			nextToken: re,
			position: ee
		};
	};
})), wr = /* @__PURE__ */ o(((e, t) => {
	var { Comment: n } = Kn(), r = Rn(), i = Sr(), a = Cr();
	t.exports = class extends r {
		atrule(e) {
			let t = e[1], n = e;
			for (; !this.tokenizer.endOfFile();) {
				let e = this.tokenizer.nextToken();
				if (e[0] === "word" && e[2] === n[3] + 1) t += e[1], n = e;
				else {
					this.tokenizer.back(e);
					break;
				}
			}
			super.atrule([
				"at-word",
				t,
				e[2],
				n[3]
			]);
		}
		comment(e) {
			if (e[4] === "inline") {
				let t = new n();
				this.init(t, e[2]), t.raws.inline = !0;
				let r = this.input.fromOffset(e[3]);
				t.source.end = {
					column: r.col,
					line: r.line,
					offset: e[3] + 1
				};
				let i = e[1].slice(2);
				if (/^\s*$/.test(i)) t.text = "", t.raws.left = i, t.raws.right = "";
				else {
					let e = i.match(/^(\s*)([^]*\S)(\s*)$/);
					t.text = e[2].replace(/(\*\/|\/\*)/g, "*//*"), t.raws.left = e[1], t.raws.right = e[3], t.raws.text = e[2];
				}
			} else super.comment(e);
		}
		createTokenizer() {
			this.tokenizer = a(this.input);
		}
		raw(e, t, n, r) {
			if (super.raw(e, t, n, r), e.raws[t]) {
				let r = e.raws[t].raw;
				e.raws[t].raw = n.reduce((e, t) => {
					if (t[0] === "comment" && t[4] === "inline") {
						let n = t[1].slice(2).replace(/(\*\/|\/\*)/g, "*//*");
						return e + "/*" + n + "*/";
					}
					return e + t[1];
				}, ""), r !== e.raws[t].raw && (e.raws[t].scss = r);
			}
		}
		rule(e) {
			let t = !1, n = 0, r = "";
			for (let i of e) if (t) i[0] !== "comment" && i[0] !== "{" && (r += i[1]);
			else if (i[0] === "space" && i[1].includes("\n")) break;
			else i[0] === "(" ? n += 1 : i[0] === ")" ? --n : n === 0 && i[0] === ":" && (t = !0);
			if (!t || r.trim() === "" || /^[#:A-Za-z-]/.test(r)) super.rule(e);
			else {
				e.pop();
				let t = new i();
				this.init(t, e[0][2]);
				let n;
				for (let t = e.length - 1; t >= 0; t--) if (e[t][0] !== "space") {
					n = e[t];
					break;
				}
				if (n[3]) {
					let e = this.input.fromOffset(n[3]);
					t.source.end = {
						column: e.col,
						line: e.line,
						offset: n[3] + 1
					};
				} else {
					let e = this.input.fromOffset(n[2]);
					t.source.end = {
						column: e.col,
						line: e.line,
						offset: n[2] + 1
					};
				}
				for (; e[0][0] !== "word";) t.raws.before += e.shift()[1];
				if (e[0][2]) {
					let n = this.input.fromOffset(e[0][2]);
					t.source.start = {
						column: n.col,
						line: n.line,
						offset: e[0][2]
					};
				}
				for (t.prop = ""; e.length;) {
					let n = e[0][0];
					if (n === ":" || n === "space" || n === "comment") break;
					t.prop += e.shift()[1];
				}
				t.raws.between = "";
				let r;
				for (; e.length;) {
					if (r = e.shift(), r[0] === ":") {
						t.raws.between += r[1];
						break;
					}
					t.raws.between += r[1];
				}
				(t.prop[0] === "_" || t.prop[0] === "*") && (t.raws.before += t.prop[0], t.prop = t.prop.slice(1)), t.raws.between += this.spacesAndCommentsFromStart(e), this.precheckMissedSemicolon(e);
				for (let n = e.length - 1; n > 0; n--) {
					if (r = e[n], r[1] === "!important") {
						t.important = !0;
						let r = this.stringFrom(e, n);
						r = this.spacesFromEnd(e) + r, r !== " !important" && (t.raws.important = r);
						break;
					}
					if (r[1] === "important") {
						let r = e.slice(0), i = "";
						for (let e = n; e > 0; e--) {
							let t = r[e][0];
							if (i.trim().indexOf("!") === 0 && t !== "space") break;
							i = r.pop()[1] + i;
						}
						i.trim().indexOf("!") === 0 && (t.important = !0, t.raws.important = i, e = r);
					}
					if (r[0] !== "space" && r[0] !== "comment") break;
				}
				this.raw(t, "value", e), t.value.includes(":") && this.checkMissedSemicolon(e), this.current = t;
			}
		}
	};
})), Tr = /* @__PURE__ */ o(((e, t) => {
	var { Input: n } = Kn(), r = wr();
	t.exports = function(e, t) {
		let i = new r(new n(e, t));
		return i.parse(), i.root;
	};
})), Er = /* @__PURE__ */ l((/* @__PURE__ */ o(((e, t) => {
	var n = xr();
	t.exports = {
		parse: Tr(),
		stringify: n
	};
})))(), 1);
Er.default.stringify, Er.default.parse;
// ../node_modules/.pnpm/postcss-value-parser@4.2.0/node_modules/postcss-value-parser/lib/parse.js
var Dr = /* @__PURE__ */ o(((e, t) => {
	var n = /^[a-f0-9?-]+$/i;
	t.exports = function(e) {
		for (var t = [], r = e, i, a, o, s, c, l, u, d, f = 0, p = r.charCodeAt(f), m = r.length, h = [{ nodes: t }], g = 0, _, v = "", y = "", b = ""; f < m;) if (p <= 32) {
			i = f;
			do
				i += 1, p = r.charCodeAt(i);
			while (p <= 32);
			s = r.slice(f, i), o = t[t.length - 1], p === 41 && g ? b = s : o && o.type === "div" ? (o.after = s, o.sourceEndIndex += s.length) : p === 44 || p === 58 || p === 47 && r.charCodeAt(i + 1) !== 42 && (!_ || _ && _.type === "function" && _.value !== "calc") ? y = s : t.push({
				type: "space",
				sourceIndex: f,
				sourceEndIndex: i,
				value: s
			}), f = i;
		} else if (p === 39 || p === 34) {
			i = f, a = p === 39 ? "'" : "\"", s = {
				type: "string",
				sourceIndex: f,
				quote: a
			};
			do
				if (c = !1, i = r.indexOf(a, i + 1), ~i) for (l = i; r.charCodeAt(l - 1) === 92;) --l, c = !c;
				else r += a, i = r.length - 1, s.unclosed = !0;
			while (c);
			s.value = r.slice(f + 1, i), s.sourceEndIndex = s.unclosed ? i : i + 1, t.push(s), f = i + 1, p = r.charCodeAt(f);
		} else if (p === 47 && r.charCodeAt(f + 1) === 42) i = r.indexOf("*/", f), s = {
			type: "comment",
			sourceIndex: f,
			sourceEndIndex: i + 2
		}, i === -1 && (s.unclosed = !0, i = r.length, s.sourceEndIndex = i), s.value = r.slice(f + 2, i), t.push(s), f = i + 2, p = r.charCodeAt(f);
		else if ((p === 47 || p === 42) && _ && _.type === "function" && _.value === "calc") s = r[f], t.push({
			type: "word",
			sourceIndex: f - y.length,
			sourceEndIndex: f + s.length,
			value: s
		}), f += 1, p = r.charCodeAt(f);
		else if (p === 47 || p === 44 || p === 58) s = r[f], t.push({
			type: "div",
			sourceIndex: f - y.length,
			sourceEndIndex: f + s.length,
			value: s,
			before: y,
			after: ""
		}), y = "", f += 1, p = r.charCodeAt(f);
		else if (p === 40) {
			i = f;
			do
				i += 1, p = r.charCodeAt(i);
			while (p <= 32);
			if (d = f, s = {
				type: "function",
				sourceIndex: f - v.length,
				value: v,
				before: r.slice(d + 1, i)
			}, f = i, v === "url" && p !== 39 && p !== 34) {
				--i;
				do
					if (c = !1, i = r.indexOf(")", i + 1), ~i) for (l = i; r.charCodeAt(l - 1) === 92;) --l, c = !c;
					else r += ")", i = r.length - 1, s.unclosed = !0;
				while (c);
				u = i;
				do
					--u, p = r.charCodeAt(u);
				while (p <= 32);
				d < u ? (f === u + 1 ? s.nodes = [] : s.nodes = [{
					type: "word",
					sourceIndex: f,
					sourceEndIndex: u + 1,
					value: r.slice(f, u + 1)
				}], s.unclosed && u + 1 !== i ? (s.after = "", s.nodes.push({
					type: "space",
					sourceIndex: u + 1,
					sourceEndIndex: i,
					value: r.slice(u + 1, i)
				})) : (s.after = r.slice(u + 1, i), s.sourceEndIndex = i)) : (s.after = "", s.nodes = []), f = i + 1, s.sourceEndIndex = s.unclosed ? i : f, p = r.charCodeAt(f), t.push(s);
			} else g += 1, s.after = "", s.sourceEndIndex = f + 1, t.push(s), h.push(s), t = s.nodes = [], _ = s;
			v = "";
		} else if (p === 41 && g) f += 1, p = r.charCodeAt(f), _.after = b, _.sourceEndIndex += b.length, b = "", --g, h[h.length - 1].sourceEndIndex = f, h.pop(), _ = h[g], t = _.nodes;
		else {
			i = f;
			do
				p === 92 && (i += 1), i += 1, p = r.charCodeAt(i);
			while (i < m && !(p <= 32 || p === 39 || p === 34 || p === 44 || p === 58 || p === 47 || p === 40 || p === 42 && _ && _.type === "function" && _.value === "calc" || p === 47 && _.type === "function" && _.value === "calc" || p === 41 && g));
			s = r.slice(f, i), p === 40 ? v = s : (s.charCodeAt(0) === 117 || s.charCodeAt(0) === 85) && s.charCodeAt(1) === 43 && n.test(s.slice(2)) ? t.push({
				type: "unicode-range",
				sourceIndex: f,
				sourceEndIndex: i,
				value: s
			}) : t.push({
				type: "word",
				sourceIndex: f,
				sourceEndIndex: i,
				value: s
			}), f = i;
		}
		for (f = h.length - 1; f; --f) h[f].unclosed = !0, h[f].sourceEndIndex = r.length;
		return h[0].nodes;
	};
})), Or = /* @__PURE__ */ o(((e, t) => {
	t.exports = function e(t, n, r) {
		for (var i = 0, a = t.length, o, s; i < a; i += 1) o = t[i], r || (s = n(o, i, t)), s !== !1 && o.type === "function" && Array.isArray(o.nodes) && e(o.nodes, n, r), r && n(o, i, t);
	};
})), kr = /* @__PURE__ */ o(((e, t) => {
	function n(e, t) {
		var n = e.type, i = e.value, a, o;
		return t && (o = t(e)) !== void 0 ? o : n === "word" || n === "space" ? i : n === "string" ? (a = e.quote || "", a + i + (e.unclosed ? "" : a)) : n === "comment" ? "/*" + i + (e.unclosed ? "" : "*/") : n === "div" ? (e.before || "") + i + (e.after || "") : Array.isArray(e.nodes) ? (a = r(e.nodes, t), n === "function" ? i + "(" + (e.before || "") + a + (e.after || "") + (e.unclosed ? "" : ")") : a) : i;
	}
	function r(e, t) {
		var r, i;
		if (Array.isArray(e)) {
			for (r = "", i = e.length - 1; ~i; --i) r = n(e[i], t) + r;
			return r;
		}
		return n(e, t);
	}
	t.exports = r;
})), Ar = /* @__PURE__ */ o(((e, t) => {
	function n(e) {
		var t = e.charCodeAt(0), n;
		if (t === 43 || t === 45) {
			if (n = e.charCodeAt(1), n >= 48 && n <= 57) return !0;
			var r = e.charCodeAt(2);
			return n === 46 && r >= 48 && r <= 57;
		}
		return t === 46 ? (n = e.charCodeAt(1), n >= 48 && n <= 57) : t >= 48 && t <= 57;
	}
	t.exports = function(e) {
		var t = 0, r = e.length, i, a, o;
		if (r === 0 || !n(e)) return !1;
		for (i = e.charCodeAt(t), (i === 43 || i === 45) && t++; t < r && (i = e.charCodeAt(t), !(i < 48 || i > 57));) t += 1;
		if (i = e.charCodeAt(t), a = e.charCodeAt(t + 1), i === 46 && a >= 48 && a <= 57) for (t += 2; t < r && (i = e.charCodeAt(t), !(i < 48 || i > 57));) t += 1;
		if (i = e.charCodeAt(t), a = e.charCodeAt(t + 1), o = e.charCodeAt(t + 2), (i === 101 || i === 69) && (a >= 48 && a <= 57 || (a === 43 || a === 45) && o >= 48 && o <= 57)) for (t += a === 43 || a === 45 ? 3 : 2; t < r && (i = e.charCodeAt(t), !(i < 48 || i > 57));) t += 1;
		return {
			number: e.slice(0, t),
			unit: e.slice(t)
		};
	};
})), jr = /* @__PURE__ */ l((/* @__PURE__ */ o(((e, t) => {
	var n = Dr(), r = Or(), i = kr();
	function a(e) {
		return this instanceof a ? (this.nodes = n(e), this) : new a(e);
	}
	a.prototype.toString = function() {
		return Array.isArray(this.nodes) ? i(this.nodes) : "";
	}, a.prototype.walk = function(e, t) {
		return r(this.nodes, e, t), this;
	}, a.unit = Ar(), a.walk = r, a.stringify = i, t.exports = a;
})))(), 1), Mr = _(je);
function I(e, t = "") {
	return t ? `${e}:${t}` : e;
}
var Nr = (e) => e.replace(/^\./u, ""), Pr = (e) => {
	let { source: t } = e;
	if (!t?.start) return;
	let n = t.end ?? t.start;
	return {
		start: {
			line: t.start.line,
			column: t.start.column
		},
		end: {
			line: n.line,
			column: n.column
		}
	};
};
function Fr(e, t) {
	let n = /* @__PURE__ */ new Map(), r = /* @__PURE__ */ new Map(), i = e.split("\n");
	for (let [e, a] of i.entries()) {
		let i = a.replace(/^\s*\*\s?/, "").match(/^@(modifier|part)\s+([\s\S]*)$/u);
		if (!i) continue;
		let o = t + e, s = {
			start: {
				line: o,
				column: 1
			},
			end: {
				line: o,
				column: a.length + 1
			}
		};
		if (i[1] === "modifier") {
			let { name: e } = Yt(i[2]);
			n.has(e) || n.set(e, s);
		} else {
			let { name: e } = Jt(i[2]);
			r.has(e) || r.set(e, s);
		}
	}
	return {
		modifierLines: n,
		partLines: r
	};
}
function Ir(e, t, n) {
	if (!e.includes("var(")) return e;
	let r = (0, jr.default)(e);
	return r.walk((e) => {
		if (e.type !== "function" || e.value !== "var") return;
		let r = e.nodes.find((e) => e.type === "word")?.value;
		if (!r?.startsWith("--")) return !1;
		let i = e.nodes.findIndex((e) => e.type === "div" && e.value === ","), a = i >= 0 ? jr.default.stringify(e.nodes.slice(i + 1)).trim() : void 0, o = n.has(r) ? void 0 : t.get(r), s = o === void 0 ? a === void 0 ? void 0 : Ir(a, t, n) : Ir(o, t, /* @__PURE__ */ new Set([...n, r]));
		return s !== void 0 && (e.type = "word", e.value = s, e.nodes = []), !1;
	}), jr.default.stringify(r.nodes);
}
var Lr = class {
	file;
	records;
	matcher;
	customPropertyValues;
	globalPrecedence;
	byName = /* @__PURE__ */ new Map();
	byClass = /* @__PURE__ */ new Map();
	constructor(e, t, n, r = /* @__PURE__ */ new Map(), i = "base") {
		this.records = e, this.file = t, this.matcher = n ?? new xt(gt), this.customPropertyValues = r, this.globalPrecedence = i;
		for (let t of e) this.byName.set(t.entry.name, t), this.byClass.set(Nr(t.entry.className), t);
	}
	resolveCustomProperty(e) {
		let t = this.customPropertyValues.get(e);
		if (t === void 0) return {};
		let n = Ir(t, this.customPropertyValues, /* @__PURE__ */ new Set([e]));
		return {
			declared: t,
			resolved: n === t ? void 0 : n
		};
	}
	get entries() {
		return this.records.map((e) => e.entry);
	}
	componentForClass(e) {
		return this.byClass.get(Nr(e))?.entry;
	}
	recordInfo(e) {
		return this.byName.get(e);
	}
	modifiersFor(e) {
		return this.byName.get(e)?.entry.modifiers ?? [];
	}
	partsFor(e) {
		return this.byName.get(e)?.entry.parts ?? [];
	}
	shadowPartsFor(e) {
		return this.byName.get(e)?.entry.shadowParts ?? [];
	}
	customPropertiesFor(e) {
		return this.byName.get(e)?.entry.cssPropertiesDeclared ?? [];
	}
	functionsFor(e) {
		return this.byName.get(e)?.entry.functions ?? [];
	}
	statesFor(e) {
		return this.byName.get(e)?.entry.states ?? [];
	}
	conditionsFor(e) {
		return this.byName.get(e)?.entry.conditions ?? [];
	}
	animationsFor(e) {
		return this.byName.get(e)?.entry.animations ?? [];
	}
	structureFor(e) {
		return this.byName.get(e)?.entry.structure;
	}
	structureVariantsFor(e) {
		return this.byName.get(e)?.entry.structureVariants;
	}
	matchedModifier(e, t) {
		let n = this.byClass.get(Nr(e))?.entry.modifiers.find((e) => this.matcher.matchesModifier(e.name, t)), r;
		for (let e of this.records) if (e.entry.global && (r = e.entry.modifiers.find((e) => this.matcher.matchesModifier(e.name, t)), r)) break;
		return this.globalPrecedence === "global" ? r ?? n : n ?? r;
	}
	isModifier(e, t) {
		return this.matchedModifier(e, this.matcher.normalizeMember(t)) !== void 0;
	}
	deprecationOf(e, t) {
		return this.matchedModifier(e, this.matcher.normalizeMember(t))?.deprecated;
	}
	aliasOf(e, t) {
		return this.matchedModifier(e, this.matcher.normalizeMember(t))?.alias;
	}
	allCustomProperties() {
		return this.records.flatMap((e) => e.entry.cssPropertiesDeclared.map((t) => ({
			property: t,
			record: e.entry.name
		})));
	}
	allFunctions() {
		return this.records.flatMap((e) => e.entry.functions.map((t) => ({
			fn: t,
			record: e.entry.name
		})));
	}
	location(e, t = "record") {
		let n = this.byName.get(e);
		if (!n) return;
		let r;
		return r = t === "record" ? n.ruleSpan ?? n.span : n.memberSpans.get(t), r ? {
			file: this.file,
			span: r
		} : void 0;
	}
	toManifest() {
		return {
			version: 1,
			file: this.file,
			entries: this.entries
		};
	}
};
function Rr(e, t, n, r) {
	let i = _(Te), a = _(Ee), o = _(De), s = Nr(n), c = (e, n) => {
		let r = Pr(n);
		r && !t.memberSpans.has(e) && t.memberSpans.set(e, r);
	};
	for (let l of e) if (l.type === "rule") {
		t.selectorText += ` ${l.selector}`, `.${Nr(l.selector.trim())}` === n && (t.ruleSpan ||= Pr(l));
		for (let e of l.selector.split(",")) {
			for (let t of e.matchAll(i)) c(I("state", t[1]), l);
			for (let t of r.pseudoStatesIn(e)) c(I("state", t.name), l);
			for (let t of e.matchAll(a)) c(I("shadow-part", t[1]), l);
			for (let t of r.pseudoElementsIn(e)) c(I("pseudo-element", t.name), l);
			let t = e.replace(o, ""), n = /* @__PURE__ */ new Set();
			for (let e of r.modifiersIn(t, s)) n.add(e.name), c(I("modifier", e.name), l);
			for (let e of r.elementsIn(t, s)) {
				c(I("part", e.name), l);
				for (let t of e.modifiers) c(I("modifier", t.name), l);
			}
			for (let e of r.statesIn(t, s)) c(I("state", e.name), l);
			for (let e of t.matchAll(Mr)) n.has(e[1]) || c(I("part", e[1]), l);
		}
		for (let e of l.nodes ?? []) {
			if (e.type !== "decl") continue;
			let n = e.prop.trim(), r = e.value.trim(), i = t.propertyValues.get(n) ?? /* @__PURE__ */ new Set();
			i.add(r), t.propertyValues.set(n, i), /\b(?:unset|initial|inherit|revert|revert-layer)\b/u.test(r) && t.resetValueUsages.push({
				property: n,
				value: r,
				span: Pr(e)
			});
		}
		l.nodes && Rr(l.nodes, t, n, r);
	} else if (l.type === "atrule") {
		if (l.name === "property") c(I("property", l.params.trim()), l);
		else if (l.name === "function") {
			let e = l.params.trim().match(/^(--[\w-]+)/u);
			e && c(I("function", e[1]), l);
		} else if (l.name === "keyframes") c(I("animation", l.params.trim()), l);
		else if (l.name === "layer") for (let e of l.params.split(",")) {
			let t = e.trim();
			t && c(I("layer", t), l);
		}
		else (l.name === "container" || l.name === "supports" || l.name === "media") && c(I("condition", `${l.name}:${l.params.trim()}`), l);
		l.nodes && Rr(l.nodes, t, n, r);
	}
}
function zr(e, t = {}) {
	let n = new xt(_t(t.modifierConvention ?? t.configuration?.modifierConvention)), r = yr(e, {
		configuration: t.configuration,
		modifierConvention: t.modifierConvention,
		parse: t.parse,
		fileName: t.file
	}), i = /* @__PURE__ */ new Map();
	for (let e of r) {
		let t = i.get(e.name) ?? [];
		t.push(e), i.set(e.name, t);
	}
	let a = /* @__PURE__ */ new Map(), o = (t.parse ?? qn.parse)(e), s;
	for (let e of o.nodes) {
		if (e.type === "comment") {
			let n = Kt(e.text, t.configuration), r = n ? i.get(n)?.shift() : void 0;
			if (n && r) {
				let n = Wt(e.text, t.configuration), i = Pr(e)?.start.line ?? 1, { modifierLines: o, partLines: c } = Fr(e.text, i), l = Pr(e);
				s = {
					entry: r,
					span: l,
					docCommentSpan: l,
					memberSpans: /* @__PURE__ */ new Map(),
					authoredModifiers: new Set(n.modifiers.keys()),
					authoredParts: new Map([...n.parts.keys()].map((e) => [e, n.partSelectors.get(e) ?? `.${e}`])),
					authoredShadowParts: new Set(n.cssParts.keys()),
					authoredModifierLines: o,
					authoredPartLines: c,
					selectorText: "",
					propertyValues: /* @__PURE__ */ new Map(),
					resetValueUsages: []
				}, a.set(r, s);
				continue;
			}
		}
		s && Rr([e], s, s.entry.className, n);
	}
	let c = r.map((e) => {
		let t = a.get(e);
		return {
			entry: e,
			span: t?.span,
			docCommentSpan: t?.docCommentSpan,
			ruleSpan: t?.ruleSpan,
			memberSpans: t?.memberSpans ?? /* @__PURE__ */ new Map(),
			authoredModifiers: t?.authoredModifiers ?? /* @__PURE__ */ new Set(),
			authoredParts: t?.authoredParts ?? /* @__PURE__ */ new Map(),
			authoredShadowParts: t?.authoredShadowParts ?? /* @__PURE__ */ new Set(),
			authoredModifierLines: t?.authoredModifierLines ?? /* @__PURE__ */ new Map(),
			authoredPartLines: t?.authoredPartLines ?? /* @__PURE__ */ new Map(),
			selectorText: t?.selectorText ?? "",
			propertyValues: t?.propertyValues ?? /* @__PURE__ */ new Map(),
			resetValueUsages: t?.resetValueUsages ?? []
		};
	}), l = /* @__PURE__ */ new Map();
	o.walkAtRules("property", (e) => {
		let t = e.params.trim();
		e.walkDecls("initial-value", (e) => {
			l.set(t, e.value);
		});
	}), o.walkDecls((e) => {
		e.prop.startsWith("--") && l.set(e.prop, e.value);
	});
	let u = t.configuration?.globalPrecedence ?? "base";
	return new Lr(c, t.file, n, l, u);
}
function Br(e, t = {}) {
	let n = [], r = [];
	return (t.parse ?? qn.parse)(e).walkDecls((e) => {
		let t = Pr(e);
		e.prop.startsWith("--") && n.push({
			name: e.prop,
			value: e.value,
			loc: t
		}), e.value.includes("var(") && (0, jr.default)(e.value).walk((e) => {
			if (e.type !== "function" || e.value !== "var") return;
			let n = e.nodes.find((e) => e.type === "word")?.value;
			if (!n?.startsWith("--")) return;
			let i = e.nodes.findIndex((e) => e.type === "div" && e.value === ","), a = i >= 0 ? jr.default.stringify(e.nodes.slice(i + 1)).trim() : void 0;
			r.push({
				name: n,
				fallback: a || void 0,
				loc: t
			});
		});
	}), {
		assignments: n,
		usages: r
	};
}
// ../node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/tokenizer/char-code-definitions.js
var Vr = 0;
function L(e) {
	return e >= 48 && e <= 57;
}
function Hr(e) {
	return L(e) || e >= 65 && e <= 70 || e >= 97 && e <= 102;
}
function Ur(e) {
	return e >= 65 && e <= 90;
}
function Wr(e) {
	return e >= 97 && e <= 122;
}
function Gr(e) {
	return Ur(e) || Wr(e);
}
function Kr(e) {
	return e >= 128;
}
function qr(e) {
	return Gr(e) || Kr(e) || e === 95;
}
function Jr(e) {
	return qr(e) || L(e) || e === 45;
}
function Yr(e) {
	return e >= 0 && e <= 8 || e === 11 || e >= 14 && e <= 31 || e === 127;
}
function Xr(e) {
	return e === 10 || e === 13 || e === 12;
}
function Zr(e) {
	return Xr(e) || e === 32 || e === 9;
}
function R(e, t) {
	return !(e !== 92 || Xr(t) || t === Vr);
}
function Qr(e, t, n) {
	return e === 45 ? qr(t) || t === 45 || R(t, n) : qr(e) ? !0 : e === 92 && R(e, t);
}
function $r(e, t, n) {
	return e === 43 || e === 45 ? L(t) ? 2 : t === 46 && L(n) ? 3 : 0 : e === 46 ? L(t) ? 2 : 0 : +!!L(e);
}
function ei(e) {
	return +(e === 65279 || e === 65534);
}
var ti = Array(128);
for (let e = 0; e < ti.length; e++) ti[e] = Zr(e) && 130 || L(e) && 131 || qr(e) && 132 || Yr(e) && 133 || e || 128;
function ni(e) {
	return e < 128 ? ti[e] : 132;
}
// ../node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/tokenizer/utils.js
function ri(e, t) {
	return t < e.length ? e.charCodeAt(t) : 0;
}
function ii(e, t, n) {
	return n === 13 && ri(e, t + 1) === 10 ? 2 : 1;
}
function ai(e, t, n) {
	let r = e.charCodeAt(t);
	return Ur(r) && (r |= 32), r === n;
}
function oi(e, t, n, r) {
	if (n - t !== r.length || t < 0 || n > e.length) return !1;
	for (let i = t; i < n; i++) {
		let n = r.charCodeAt(i - t), a = e.charCodeAt(i);
		if (Ur(a) && (a |= 32), a !== n) return !1;
	}
	return !0;
}
function si(e, t) {
	for (; t >= 0 && Zr(e.charCodeAt(t)); t--);
	return t + 1;
}
function ci(e, t) {
	for (; t < e.length && Zr(e.charCodeAt(t)); t++);
	return t;
}
function li(e, t) {
	for (; t < e.length && L(e.charCodeAt(t)); t++);
	return t;
}
function ui(e, t) {
	if (t += 2, Hr(ri(e, t - 1))) {
		for (let n = Math.min(e.length, t + 5); t < n && Hr(ri(e, t)); t++);
		let n = ri(e, t);
		Zr(n) && (t += ii(e, t, n));
	}
	return t;
}
function di(e, t) {
	for (; t < e.length; t++) {
		let n = e.charCodeAt(t);
		if (!Jr(n)) {
			if (R(n, ri(e, t + 1))) t = ui(e, t) - 1;
			else break;
		}
	}
	return t;
}
function fi(e, t) {
	let n = e.charCodeAt(t);
	if ((n === 43 || n === 45) && (n = e.charCodeAt(t += 1)), L(n) && (t = li(e, t + 1), n = e.charCodeAt(t)), n === 46 && L(e.charCodeAt(t + 1)) && (t += 2, t = li(e, t)), ai(e, t, 101)) {
		let r = 0;
		n = e.charCodeAt(t + 1), (n === 45 || n === 43) && (r = 1, n = e.charCodeAt(t + 2)), L(n) && (t = li(e, t + 1 + r + 1));
	}
	return t;
}
function pi(e, t) {
	for (; t < e.length; t++) {
		let n = e.charCodeAt(t);
		if (n === 41) {
			t++;
			break;
		}
		R(n, ri(e, t + 1)) && (t = ui(e, t));
	}
	return t;
}
function mi(e) {
	if (e.length === 1 && !Hr(e.charCodeAt(0))) return e[0];
	let t = parseInt(e, 16);
	return (t === 0 || t >= 55296 && t <= 57343 || t > 1114111) && (t = 65533), String.fromCodePoint(t);
}
// ../node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/tokenizer/names.js
var hi = /* @__PURE__ */ "EOF-token.ident-token.function-token.at-keyword-token.hash-token.string-token.bad-string-token.url-token.bad-url-token.delim-token.number-token.percentage-token.dimension-token.whitespace-token.CDO-token.CDC-token.colon-token.semicolon-token.comma-token.[-token.]-token.(-token.)-token.{-token.}-token.comment-token".split("."), gi = 16384;
function _i(e = null, t) {
	return e === null || e.length < t ? new Uint32Array(Math.max(t + 1024, gi)) : e;
}
// ../node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/tokenizer/OffsetToLocation.js
var vi = 10, yi = 12, bi = 13;
function xi(e) {
	let t = e.source, n = t.length, r = t.length > 0 ? ei(t.charCodeAt(0)) : 0, i = _i(e.lines, n), a = _i(e.columns, n), o = e.startLine, s = e.startColumn;
	for (let e = r; e < n; e++) {
		let r = t.charCodeAt(e);
		i[e] = o, a[e] = s++, (r === vi || r === bi || r === yi) && (r === bi && e + 1 < n && t.charCodeAt(e + 1) === vi && (e++, i[e] = o, a[e] = s), o++, s = 1);
	}
	i[n] = o, a[n] = s, e.lines = i, e.columns = a, e.computed = !0;
}
var Si = class {
	constructor(e, t, n, r) {
		this.setSource(e, t, n, r), this.lines = null, this.columns = null;
	}
	setSource(e = "", t = 0, n = 1, r = 1) {
		this.source = e, this.startOffset = t, this.startLine = n, this.startColumn = r, this.computed = !1;
	}
	getLocation(e, t) {
		return this.computed || xi(this), {
			source: t,
			offset: this.startOffset + e,
			line: this.lines[e],
			column: this.columns[e]
		};
	}
	getLocationRange(e, t, n) {
		return this.computed || xi(this), {
			source: n,
			start: {
				offset: this.startOffset + e,
				line: this.lines[e],
				column: this.columns[e]
			},
			end: {
				offset: this.startOffset + t,
				line: this.lines[t],
				column: this.columns[t]
			}
		};
	}
}, z = 16777215, B = 24, Ci = 1, wi = 2, Ti = /* @__PURE__ */ new Uint8Array(32);
Ti[2] = 22, Ti[21] = 22, Ti[19] = 20, Ti[23] = 24;
var V = /* @__PURE__ */ new Uint8Array(32);
V[2] = Ci, V[21] = Ci, V[19] = Ci, V[23] = Ci, V[22] = wi, V[20] = wi, V[24] = wi;
function Ei(e, t, n) {
	return e < t ? t : e > n ? n : e;
}
var Di = class {
	constructor(e, t) {
		this.setSource(e, t);
	}
	reset() {
		this.eof = !1, this.tokenIndex = -1, this.tokenType = 0, this.tokenStart = this.firstCharOffset, this.tokenEnd = this.firstCharOffset;
	}
	setSource(e = "", t = () => {}) {
		e = String(e || "");
		let n = e.length, r = _i(this.offsetAndType, e.length + 1), i = _i(this.balance, e.length + 1), a = 0, o = -1, s = 0, c = e.length;
		this.offsetAndType = null, this.balance = null, i.fill(0), t(e, (e, t, n) => {
			let l = a++;
			if (r[l] = e << B | n, o === -1 && (o = t), i[l] = c, e === s) {
				let e = i[c];
				i[c] = l, c = e, s = Ti[r[e] >> B];
			} else this.isBlockOpenerTokenType(e) && (c = l, s = Ti[e]);
		}), r[a] = 0 << B | n, i[a] = a;
		for (let e = 0; e < a; e++) {
			let t = i[e];
			if (t <= e) {
				let n = i[t];
				n !== e && (i[e] = n);
			} else t > a && (i[e] = a);
		}
		this.source = e, this.firstCharOffset = o === -1 ? 0 : o, this.tokenCount = a, this.offsetAndType = r, this.balance = i, this.reset(), this.next();
	}
	lookupType(e) {
		return e += this.tokenIndex, e < this.tokenCount ? this.offsetAndType[e] >> B : 0;
	}
	lookupTypeNonSC(e) {
		for (let t = this.tokenIndex; t < this.tokenCount; t++) {
			let n = this.offsetAndType[t] >> B;
			if (n !== 13 && n !== 25 && e-- === 0) return n;
		}
		return 0;
	}
	lookupOffset(e) {
		return e += this.tokenIndex, e < this.tokenCount ? this.offsetAndType[e - 1] & z : this.source.length;
	}
	lookupOffsetNonSC(e) {
		for (let t = this.tokenIndex; t < this.tokenCount; t++) {
			let n = this.offsetAndType[t] >> B;
			if (n !== 13 && n !== 25 && e-- === 0) return t - this.tokenIndex;
		}
		return 0;
	}
	lookupValue(e, t) {
		return e += this.tokenIndex, e < this.tokenCount && oi(this.source, this.offsetAndType[e - 1] & z, this.offsetAndType[e] & z, t);
	}
	getTokenStart(e) {
		return e === this.tokenIndex ? this.tokenStart : e > 0 ? e < this.tokenCount ? this.offsetAndType[e - 1] & z : this.offsetAndType[this.tokenCount] & z : this.firstCharOffset;
	}
	getTokenEnd(e) {
		return e === this.tokenIndex ? this.tokenEnd : this.offsetAndType[Ei(e, 0, this.tokenCount)] & z;
	}
	getTokenType(e) {
		return e === this.tokenIndex ? this.tokenType : this.offsetAndType[Ei(e, 0, this.tokenCount)] >> B;
	}
	substrToCursor(e) {
		return this.source.substring(e, this.tokenStart);
	}
	isBlockOpenerTokenType(e) {
		return V[e] === Ci;
	}
	isBlockCloserTokenType(e) {
		return V[e] === wi;
	}
	getBlockTokenPairIndex(e) {
		let t = this.getTokenType(e);
		if (V[t] === 1) {
			let n = this.balance[e], r = this.getTokenType(n);
			return Ti[t] === r ? n : -1;
		}
		if (V[t] === 2) {
			let n = this.balance[e];
			return Ti[this.getTokenType(n)] === t ? n : -1;
		}
		return -1;
	}
	isBalanceEdge(e) {
		return this.balance[this.tokenIndex] < e;
	}
	isDelim(e, t) {
		return t ? this.lookupType(t) === 9 && this.source.charCodeAt(this.lookupOffset(t)) === e : this.tokenType === 9 && this.source.charCodeAt(this.tokenStart) === e;
	}
	skip(e) {
		let t = this.tokenIndex + e;
		t < this.tokenCount ? (this.tokenIndex = t, this.tokenStart = this.offsetAndType[t - 1] & z, t = this.offsetAndType[t], this.tokenType = t >> B, this.tokenEnd = t & z) : (this.tokenIndex = this.tokenCount, this.next());
	}
	next() {
		let e = this.tokenIndex + 1;
		e < this.tokenCount ? (this.tokenIndex = e, this.tokenStart = this.tokenEnd, e = this.offsetAndType[e], this.tokenType = e >> B, this.tokenEnd = e & z) : (this.eof = !0, this.tokenIndex = this.tokenCount, this.tokenType = 0, this.tokenStart = this.tokenEnd = this.source.length);
	}
	skipSC() {
		for (; this.tokenType === 13 || this.tokenType === 25;) this.next();
	}
	skipUntilBalanced(e, t) {
		let n = e, r = 0, i = 0;
		loop: for (; n < this.tokenCount; n++) {
			if (r = this.balance[n], r < e) break loop;
			switch (i = n > 0 ? this.offsetAndType[n - 1] & z : this.firstCharOffset, t(this.source.charCodeAt(i))) {
				case 1: break loop;
				case 2:
					n++;
					break loop;
				default: this.isBlockOpenerTokenType(this.offsetAndType[n] >> B) && (n = r);
			}
		}
		this.skip(n - this.tokenIndex);
	}
	forEachToken(e) {
		for (let t = 0, n = this.firstCharOffset; t < this.tokenCount; t++) {
			let r = n, i = this.offsetAndType[t], a = i & z, o = i >> B;
			n = a, e(o, r, a, t);
		}
	}
	dump() {
		let e = Array(this.tokenCount);
		return this.forEachToken((t, n, r, i) => {
			e[i] = {
				idx: i,
				type: hi[t],
				chunk: this.source.substring(n, r),
				balance: this.balance[i]
			};
		}), e;
	}
};
// ../node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/tokenizer/index.js
function Oi(e, t) {
	function n(t) {
		return t < s ? e.charCodeAt(t) : 0;
	}
	function r() {
		l = fi(e, l), Qr(n(l), n(l + 1), n(l + 2)) ? (u = 12, l = di(e, l)) : n(l) === 37 ? (u = 11, l++) : u = 10;
	}
	function i() {
		let t = l;
		if (l = di(e, l), oi(e, t, l, "url") && n(l) === 40) {
			if (l = ci(e, l + 1), n(l) === 34 || n(l) === 39) {
				u = 2, l = t + 4;
				return;
			}
			o();
		} else n(l) === 40 ? (u = 2, l++) : u = 1;
	}
	function a(t) {
		for (t ||= n(l++), u = 5; l < e.length; l++) {
			let r = e.charCodeAt(l);
			switch (ni(r)) {
				case t:
					l++;
					return;
				case 130:
					if (Xr(r)) {
						l += ii(e, l, r), u = 6;
						return;
					}
					break;
				case 92:
					if (l === e.length - 1) break;
					let i = n(l + 1);
					Xr(i) ? l += ii(e, l + 1, i) : R(r, i) && (l = ui(e, l) - 1);
			}
		}
	}
	function o() {
		for (u = 7, l = ci(e, l); l < e.length; l++) {
			let t = e.charCodeAt(l);
			switch (ni(t)) {
				case 41:
					l++;
					return;
				case 130:
					if (l = ci(e, l), n(l) === 41 || l >= e.length) {
						l < e.length && l++;
						return;
					}
					l = pi(e, l), u = 8;
					return;
				case 34:
				case 39:
				case 40:
				case 133:
					l = pi(e, l), u = 8;
					return;
				case 92:
					if (R(t, n(l + 1))) {
						l = ui(e, l) - 1;
						break;
					}
					l = pi(e, l), u = 8;
					return;
			}
		}
	}
	e = String(e || "");
	let s = e.length, c = ei(n(0)), l = c, u;
	for (; l < s;) {
		let o = e.charCodeAt(l);
		switch (ni(o)) {
			case 130:
				u = 13, l = ci(e, l + 1);
				break;
			case 34:
				a();
				break;
			case 35:
				Jr(n(l + 1)) || R(n(l + 1), n(l + 2)) ? (u = 4, l = di(e, l + 1)) : (u = 9, l++);
				break;
			case 39:
				a();
				break;
			case 40:
				u = 21, l++;
				break;
			case 41:
				u = 22, l++;
				break;
			case 43:
				$r(o, n(l + 1), n(l + 2)) ? r() : (u = 9, l++);
				break;
			case 44:
				u = 18, l++;
				break;
			case 45:
				$r(o, n(l + 1), n(l + 2)) ? r() : n(l + 1) === 45 && n(l + 2) === 62 ? (u = 15, l += 3) : Qr(o, n(l + 1), n(l + 2)) ? i() : (u = 9, l++);
				break;
			case 46:
				$r(o, n(l + 1), n(l + 2)) ? r() : (u = 9, l++);
				break;
			case 47:
				n(l + 1) === 42 ? (u = 25, l = e.indexOf("*/", l + 2), l = l === -1 ? e.length : l + 2) : (u = 9, l++);
				break;
			case 58:
				u = 16, l++;
				break;
			case 59:
				u = 17, l++;
				break;
			case 60:
				n(l + 1) === 33 && n(l + 2) === 45 && n(l + 3) === 45 ? (u = 14, l += 4) : (u = 9, l++);
				break;
			case 64:
				Qr(n(l + 1), n(l + 2), n(l + 3)) ? (u = 3, l = di(e, l + 1)) : (u = 9, l++);
				break;
			case 91:
				u = 19, l++;
				break;
			case 92:
				R(o, n(l + 1)) ? i() : (u = 9, l++);
				break;
			case 93:
				u = 20, l++;
				break;
			case 123:
				u = 23, l++;
				break;
			case 125:
				u = 24, l++;
				break;
			case 131:
				r();
				break;
			case 132:
				i();
				break;
			default: u = 9, l++;
		}
		t(u, c, c = l);
	}
}
// ../node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/utils/List.js
var ki = null, Ai = class e {
	static createItem(e) {
		return {
			prev: null,
			next: null,
			data: e
		};
	}
	constructor() {
		this.head = null, this.tail = null, this.cursor = null;
	}
	createItem(t) {
		return e.createItem(t);
	}
	allocateCursor(e, t) {
		let n;
		return ki === null ? n = {
			prev: e,
			next: t,
			cursor: this.cursor
		} : (n = ki, ki = ki.cursor, n.prev = e, n.next = t, n.cursor = this.cursor), this.cursor = n, n;
	}
	releaseCursor() {
		let { cursor: e } = this;
		this.cursor = e.cursor, e.prev = null, e.next = null, e.cursor = ki, ki = e;
	}
	updateCursors(e, t, n, r) {
		let { cursor: i } = this;
		for (; i !== null;) i.prev === e && (i.prev = t), i.next === n && (i.next = r), i = i.cursor;
	}
	*[Symbol.iterator]() {
		for (let e = this.head; e !== null; e = e.next) yield e.data;
	}
	get size() {
		let e = 0;
		for (let t = this.head; t !== null; t = t.next) e++;
		return e;
	}
	get isEmpty() {
		return this.head === null;
	}
	get first() {
		return this.head && this.head.data;
	}
	get last() {
		return this.tail && this.tail.data;
	}
	fromArray(t) {
		let n = null;
		this.head = null;
		for (let r of t) {
			let t = e.createItem(r);
			n === null ? this.head = t : n.next = t, t.prev = n, n = t;
		}
		return this.tail = n, this;
	}
	toArray() {
		return [...this];
	}
	toJSON() {
		return [...this];
	}
	forEach(e, t = this) {
		let n = this.allocateCursor(null, this.head);
		for (; n.next !== null;) {
			let r = n.next;
			n.next = r.next, e.call(t, r.data, r, this);
		}
		this.releaseCursor();
	}
	forEachRight(e, t = this) {
		let n = this.allocateCursor(this.tail, null);
		for (; n.prev !== null;) {
			let r = n.prev;
			n.prev = r.prev, e.call(t, r.data, r, this);
		}
		this.releaseCursor();
	}
	reduce(e, t, n = this) {
		let r = this.allocateCursor(null, this.head), i = t, a;
		for (; r.next !== null;) a = r.next, r.next = a.next, i = e.call(n, i, a.data, a, this);
		return this.releaseCursor(), i;
	}
	reduceRight(e, t, n = this) {
		let r = this.allocateCursor(this.tail, null), i = t, a;
		for (; r.prev !== null;) a = r.prev, r.prev = a.prev, i = e.call(n, i, a.data, a, this);
		return this.releaseCursor(), i;
	}
	some(e, t = this) {
		for (let n = this.head; n !== null; n = n.next) if (e.call(t, n.data, n, this)) return !0;
		return !1;
	}
	map(t, n = this) {
		let r = new e();
		for (let e = this.head; e !== null; e = e.next) r.appendData(t.call(n, e.data, e, this));
		return r;
	}
	filter(t, n = this) {
		let r = new e();
		for (let e = this.head; e !== null; e = e.next) t.call(n, e.data, e, this) && r.appendData(e.data);
		return r;
	}
	nextUntil(e, t, n = this) {
		if (e === null) return;
		let r = this.allocateCursor(null, e);
		for (; r.next !== null;) {
			let e = r.next;
			if (r.next = e.next, t.call(n, e.data, e, this)) break;
		}
		this.releaseCursor();
	}
	prevUntil(e, t, n = this) {
		if (e === null) return;
		let r = this.allocateCursor(e, null);
		for (; r.prev !== null;) {
			let e = r.prev;
			if (r.prev = e.prev, t.call(n, e.data, e, this)) break;
		}
		this.releaseCursor();
	}
	clear() {
		this.head = null, this.tail = null;
	}
	copy() {
		let t = new e();
		for (let e of this) t.appendData(e);
		return t;
	}
	prepend(e) {
		return this.updateCursors(null, e, this.head, e), this.head === null ? this.tail = e : (this.head.prev = e, e.next = this.head), this.head = e, this;
	}
	prependData(t) {
		return this.prepend(e.createItem(t));
	}
	append(e) {
		return this.insert(e);
	}
	appendData(t) {
		return this.insert(e.createItem(t));
	}
	insert(e, t = null) {
		if (t !== null) {
			if (this.updateCursors(t.prev, e, t, e), t.prev === null) {
				if (this.head !== t) throw Error("before doesn't belong to list");
				this.head = e, t.prev = e, e.next = t, this.updateCursors(null, e);
			} else t.prev.next = e, e.prev = t.prev, t.prev = e, e.next = t;
		} else this.updateCursors(this.tail, e, null, e), this.tail === null ? this.head = e : (this.tail.next = e, e.prev = this.tail), this.tail = e;
		return this;
	}
	insertData(t, n) {
		return this.insert(e.createItem(t), n);
	}
	remove(e) {
		if (this.updateCursors(e, e.prev, e, e.next), e.prev !== null) e.prev.next = e.next;
		else {
			if (this.head !== e) throw Error("item doesn't belong to list");
			this.head = e.next;
		}
		if (e.next !== null) e.next.prev = e.prev;
		else {
			if (this.tail !== e) throw Error("item doesn't belong to list");
			this.tail = e.prev;
		}
		return e.prev = null, e.next = null, e;
	}
	push(t) {
		this.insert(e.createItem(t));
	}
	pop() {
		return this.tail === null ? null : this.remove(this.tail);
	}
	unshift(t) {
		this.prepend(e.createItem(t));
	}
	shift() {
		return this.head === null ? null : this.remove(this.head);
	}
	prependList(e) {
		return this.insertList(e, this.head);
	}
	appendList(e) {
		return this.insertList(e);
	}
	insertList(e, t) {
		return e.head === null || (t == null ? (this.updateCursors(this.tail, e.tail, null, e.head), this.tail === null ? this.head = e.head : (this.tail.next = e.head, e.head.prev = this.tail), this.tail = e.tail) : (this.updateCursors(t.prev, e.tail, t, e.head), t.prev === null ? this.head = e.head : (t.prev.next = e.head, e.head.prev = t.prev), t.prev = e.tail, e.tail.next = t), e.head = null, e.tail = null), this;
	}
	replace(e, t) {
		"head" in t ? this.insertList(t, e) : this.insert(t, e), this.remove(e);
	}
};
// ../node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/utils/create-custom-error.js
function ji(e, t) {
	let n = Object.create(SyntaxError.prototype), r = /* @__PURE__ */ Error();
	return Object.assign(n, {
		name: e,
		message: t,
		get stack() {
			return (r.stack || "").replace(/^(.+\n){1,3}/, `${e}: ${t}\n`);
		}
	});
}
// ../node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/parser/SyntaxError.js
var Mi = 100, Ni = 60, Pi = "    ";
function Fi({ source: e, line: t, column: n, baseLine: r, baseColumn: i }, a) {
	function o(e, t) {
		return s.slice(e, t).map((t, n) => String(e + n + 1).padStart(u) + " |" + t).join("\n");
	}
	let s = ("\n".repeat(Math.max(r - 1, 0)) + " ".repeat(Math.max(i - 1, 0)) + e).split(/\r\n?|\n|\f/), c = Math.max(1, t - a) - 1, l = Math.min(t + a, s.length + 1), u = Math.max(4, String(l).length) + 1, d = 0;
	n += 3 * (s[t - 1].substr(0, n - 1).match(/\t/g) || []).length, n > Mi && (d = n - Ni + 3, n = 58);
	for (let e = c; e <= l; e++) e >= 0 && e < s.length && (s[e] = s[e].replace(/\t/g, Pi), s[e] = (d > 0 && s[e].length > d ? "…" : "") + s[e].substr(d, 98) + (s[e].length > d + Mi - 1 ? "…" : ""));
	return [
		o(c, t),
		Array(n + u + 2).join("-") + "^",
		o(t, l)
	].filter(Boolean).join("\n").replace(/^(\s+\d+\s+\|\n)+/, "").replace(/\n(\s+\d+\s+\|)+$/, "");
}
function Ii(e, t, n, r, i, a = 1, o = 1) {
	return Object.assign(ji("SyntaxError", e), {
		source: t,
		offset: n,
		line: r,
		column: i,
		sourceFragment(e) {
			return Fi({
				source: t,
				line: r,
				column: i,
				baseLine: a,
				baseColumn: o
			}, isNaN(e) ? 0 : e);
		},
		get formattedMessage() {
			return `Parse error: ${e}\n` + Fi({
				source: t,
				line: r,
				column: i,
				baseLine: a,
				baseColumn: o
			}, 2);
		}
	});
}
// ../node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/parser/sequence.js
function Li(e) {
	let t = this.createList(), n = !1, r = { recognizer: e };
	for (; !this.eof;) {
		switch (this.tokenType) {
			case 25:
				this.next();
				continue;
			case 13:
				n = !0, this.next();
				continue;
		}
		let i = e.getNode.call(this, r);
		if (i === void 0) break;
		n &&= (e.onWhiteSpace && e.onWhiteSpace.call(this, i, t, r), !1), t.push(i);
	}
	return n && e.onWhiteSpace && e.onWhiteSpace.call(this, null, t, r), t;
}
// ../node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/parser/create.js
var Ri = () => {}, zi = 33, Bi = 35, Vi = 59, Hi = 123, Ui = 0, Wi = {
	createList() {
		return [];
	},
	createSingleNodeList(e) {
		return [e];
	},
	getFirstListNode(e) {
		return e && e[0] || null;
	},
	getLastListNode(e) {
		return e && e.length > 0 ? e[e.length - 1] : null;
	}
}, Gi = {
	createList() {
		return new Ai();
	},
	createSingleNodeList(e) {
		return new Ai().appendData(e);
	},
	getFirstListNode(e) {
		return e && e.first;
	},
	getLastListNode(e) {
		return e && e.last;
	}
};
function Ki(e) {
	return function() {
		return this[e]();
	};
}
function qi(e) {
	let t = Object.create(null);
	for (let n of Object.keys(e)) {
		let r = e[n], i = r.parse || r;
		i && (t[n] = i);
	}
	return t;
}
function Ji(e) {
	let t = {
		context: Object.create(null),
		features: Object.assign(Object.create(null), e.features),
		scope: Object.assign(Object.create(null), e.scope),
		atrule: qi(e.atrule),
		pseudo: qi(e.pseudo),
		node: qi(e.node)
	};
	for (let [n, r] of Object.entries(e.parseContext)) switch (typeof r) {
		case "function":
			t.context[n] = r;
			break;
		case "string": t.context[n] = Ki(r);
	}
	return {
		config: t,
		...t,
		...t.node
	};
}
function Yi(e) {
	let t = "", n = "<unknown>", r = !1, i = Ri, a = !1, o = new Si(), s = Object.assign(new Di(), Ji(e || {}), {
		parseAtrulePrelude: !0,
		parseRulePrelude: !0,
		parseValue: !0,
		parseCustomProperty: !1,
		readSequence: Li,
		consumeUntilBalanceEnd: () => 0,
		consumeUntilLeftCurlyBracket(e) {
			return +(e === Hi);
		},
		consumeUntilLeftCurlyBracketOrSemicolon(e) {
			return +(e === Hi || e === Vi);
		},
		consumeUntilExclamationMarkOrSemicolon(e) {
			return +(e === zi || e === Vi);
		},
		consumeUntilSemicolonIncluded(e) {
			return e === Vi ? 2 : 0;
		},
		createList: Ri,
		createSingleNodeList: Ri,
		getFirstListNode: Ri,
		getLastListNode: Ri,
		parseWithFallback(e, t) {
			let n = this.tokenIndex;
			try {
				return e.call(this);
			} catch (e) {
				if (a) throw e;
				this.skip(n - this.tokenIndex);
				let r = t.call(this);
				return a = !0, i(e, r), a = !1, r;
			}
		},
		lookupNonWSType(e) {
			let t;
			do
				if (t = this.lookupType(e++), t !== 13 && t !== 25) return t;
			while (t !== Ui);
			return Ui;
		},
		charCodeAt(e) {
			return e >= 0 && e < t.length ? t.charCodeAt(e) : 0;
		},
		substring(e, n) {
			return t.substring(e, n);
		},
		substrToCursor(e) {
			return this.source.substring(e, this.tokenStart);
		},
		cmpChar(e, n) {
			return ai(t, e, n);
		},
		cmpStr(e, n, r) {
			return oi(t, e, n, r);
		},
		consume(e) {
			let t = this.tokenStart;
			return this.eat(e), this.substrToCursor(t);
		},
		consumeFunctionName() {
			let e = t.substring(this.tokenStart, this.tokenEnd - 1);
			return this.eat(2), e;
		},
		consumeNumber(e) {
			let n = t.substring(this.tokenStart, fi(t, this.tokenStart));
			return this.eat(e), n;
		},
		eat(e) {
			if (this.tokenType !== e) {
				let t = hi[e].slice(0, -6).replace(/-/g, " ").replace(/^./, (e) => e.toUpperCase()), n = `${/[[\](){}]/.test(t) ? `"${t}"` : t} is expected`, r = this.tokenStart;
				switch (e) {
					case 1:
						this.tokenType === 2 || this.tokenType === 7 ? (r = this.tokenEnd - 1, n = "Identifier is expected but function found") : n = "Identifier is expected";
						break;
					case 4:
						this.isDelim(Bi) && (this.next(), r++, n = "Name is expected");
						break;
					case 11: this.tokenType === 10 && (r = this.tokenEnd, n = "Percent sign is expected");
				}
				this.error(n, r);
			}
			this.next();
		},
		eatIdent(e) {
			(this.tokenType !== 1 || this.lookupValue(0, e) === !1) && this.error(`Identifier "${e}" is expected`), this.next();
		},
		eatDelim(e) {
			this.isDelim(e) || this.error(`Delim "${String.fromCharCode(e)}" is expected`), this.next();
		},
		getLocation(e, t) {
			return r ? o.getLocationRange(e, t, n) : null;
		},
		getLocationFromList(e) {
			if (r) {
				let t = this.getFirstListNode(e), r = this.getLastListNode(e);
				return o.getLocationRange(t === null ? this.tokenStart : t.loc.start.offset - o.startOffset, r === null ? this.tokenStart : r.loc.end.offset - o.startOffset, n);
			}
			return null;
		},
		error(e, n) {
			let r = n !== void 0 && n < t.length ? o.getLocation(n) : this.eof ? o.getLocation(si(t, t.length - 1)) : o.getLocation(this.tokenStart);
			throw new Ii(e || "Unexpected input", t, r.offset, r.line, r.column, o.startLine, o.startColumn);
		}
	}), c = () => ({
		filename: n,
		source: t,
		tokenCount: s.tokenCount,
		getTokenType: (e) => s.getTokenType(e),
		getTokenTypeName: (e) => hi[s.getTokenType(e)],
		getTokenStart: (e) => s.getTokenStart(e),
		getTokenEnd: (e) => s.getTokenEnd(e),
		getTokenValue: (e) => s.source.substring(s.getTokenStart(e), s.getTokenEnd(e)),
		substring: (e, t) => s.source.substring(e, t),
		balance: s.balance.subarray(0, s.tokenCount + 1),
		isBlockOpenerTokenType: s.isBlockOpenerTokenType,
		isBlockCloserTokenType: s.isBlockCloserTokenType,
		getBlockTokenPairIndex: (e) => s.getBlockTokenPairIndex(e),
		getLocation: (e) => o.getLocation(e, n),
		getRangeLocation: (e, t) => o.getLocationRange(e, t, n)
	});
	return Object.assign(function(e, l) {
		t = e, l ||= {}, s.setSource(t, Oi), o.setSource(t, l.offset, l.line, l.column), n = l.filename || "<unknown>", r = !!l.positions, i = typeof l.onParseError == "function" ? l.onParseError : Ri, a = !1, s.parseAtrulePrelude = "parseAtrulePrelude" in l ? !!l.parseAtrulePrelude : !0, s.parseRulePrelude = "parseRulePrelude" in l ? !!l.parseRulePrelude : !0, s.parseValue = "parseValue" in l ? !!l.parseValue : !0, s.parseCustomProperty = "parseCustomProperty" in l && !!l.parseCustomProperty;
		let { context: u = "default", list: d = !0, onComment: f, onToken: p } = l;
		if (!(u in s.context)) throw Error("Unknown context `" + u + "`");
		Object.assign(s, d ? Gi : Wi), Array.isArray(p) ? s.forEachToken((e, t, n) => {
			p.push({
				type: e,
				start: t,
				end: n
			});
		}) : typeof p == "function" && s.forEachToken(p.bind(c())), typeof f == "function" && s.forEachToken((e, n, r) => {
			if (e === 25) {
				let e = s.getLocation(n, r), i = oi(t, r - 2, r, "*/") ? t.slice(n + 2, r - 2) : t.slice(n + 2, r);
				f(i, e);
			}
		});
		let m = s.context[u].call(s, l);
		return s.eof || s.error(), m;
	}, {
		SyntaxError: Ii,
		config: s.config
	});
}
// ../node_modules/.pnpm/source-map-js@1.2.2/node_modules/source-map-js/lib/base64.js
var Xi = /* @__PURE__ */ o(((e) => {
	var t = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/".split("");
	e.encode = function(e) {
		if (0 <= e && e < t.length) return t[e];
		throw TypeError("Must be between 0 and 63: " + e);
	}, e.decode = function(e) {
		var t = 65, n = 90, r = 97, i = 122, a = 48;
		return t <= e && e <= n ? e - t : r <= e && e <= i ? e - r + 26 : a <= e && e <= 57 ? e - a + 52 : e == 43 ? 62 : e == 47 ? 63 : -1;
	};
})), Zi = /* @__PURE__ */ o(((e) => {
	var t = Xi(), n = 5, r = 1 << n, i = r - 1, a = r;
	function o(e) {
		return e < 0 ? (-e << 1) + 1 : (e << 1) + 0;
	}
	function s(e) {
		var t = (e & 1) == 1, n = e >> 1;
		return t ? -n : n;
	}
	e.encode = function(e) {
		var r = "", s, c = o(e);
		do
			s = c & i, c >>>= n, c > 0 && (s |= a), r += t.encode(s);
		while (c > 0);
		return r;
	}, e.decode = function(e, r, o) {
		var c = e.length, l = 0, u = 0, d, f;
		do {
			if (r >= c) throw Error("Expected more digits in base 64 VLQ value.");
			if (f = t.decode(e.charCodeAt(r++)), f === -1) throw Error("Invalid base64 digit: " + e.charAt(r - 1));
			d = !!(f & a), f &= i, l += f << u, u += n;
		} while (d);
		o.value = s(l), o.rest = r;
	};
})), Qi = /* @__PURE__ */ o(((e) => {
	function t(e, t, n) {
		if (t in e) return e[t];
		if (arguments.length === 3) return n;
		throw Error("\"" + t + "\" is a required argument.");
	}
	e.getArg = t;
	var n = /^(?:([\w+\-.]+):)?\/\/(?:(\w+:\w+)@)?([\w.-]*)(?::(\d+))?(.*)$/, r = /^data:.+\,.+$/;
	function i(e) {
		var t = e.match(n);
		return t ? {
			scheme: t[1],
			auth: t[2],
			host: t[3],
			port: t[4],
			path: t[5]
		} : null;
	}
	e.urlParse = i;
	function a(e) {
		var t = "";
		return e.scheme && (t += e.scheme + ":"), t += "//", e.auth && (t += e.auth + "@"), e.host && (t += e.host), e.port && (t += ":" + e.port), e.path && (t += e.path), t;
	}
	e.urlGenerate = a;
	var o = 32;
	function s(e) {
		var t = [];
		return function(n) {
			for (var r = 0; r < t.length; r++) if (t[r].input === n) {
				var i = t[0];
				return t[0] = t[r], t[r] = i, t[0].result;
			}
			var a = e(n);
			return t.unshift({
				input: n,
				result: a
			}), t.length > o && t.pop(), a;
		};
	}
	var c = s(function(t) {
		var n = t, r = i(t);
		if (r) {
			if (!r.path) return t;
			n = r.path;
		}
		for (var o = e.isAbsolute(n), s = [], c = 0, l = 0;;) {
			if (c = l, l = n.indexOf("/", c), l === -1) {
				s.push(n.slice(c));
				break;
			}
			for (s.push(n.slice(c, l)); l < n.length && n[l] === "/";) l++;
		}
		for (var u, d = 0, l = s.length - 1; l >= 0; l--) u = s[l], u === "." ? s.splice(l, 1) : u === ".." ? d++ : d > 0 && (u === "" ? (s.splice(l + 1, d), d = 0) : (s.splice(l, 2), d--));
		return n = s.join("/"), n === "" && (n = o ? "/" : "."), r ? (r.path = n, a(r)) : n;
	});
	e.normalize = c;
	function l(e, t) {
		e === "" && (e = "."), t === "" && (t = ".");
		var n = i(t), o = i(e);
		if (o && (e = o.path || "/"), n && !n.scheme) return o && (n.scheme = o.scheme), a(n);
		if (n || t.match(r)) return t;
		if (o && !o.host && !o.path) return o.host = t, a(o);
		var s = t.charAt(0) === "/" ? t : c(e.replace(/\/+$/, "") + "/" + t);
		return o ? (o.path = s, a(o)) : s;
	}
	e.join = l, e.isAbsolute = function(e) {
		return e.charAt(0) === "/" || n.test(e);
	};
	function u(e, t) {
		e === "" && (e = "."), e = e.replace(/\/$/, "");
		for (var n = 0; t.indexOf(e + "/") !== 0;) {
			var r = e.lastIndexOf("/");
			if (r < 0 || (e = e.slice(0, r), e.match(/^([^\/]+:\/)?\/*$/))) return t;
			++n;
		}
		return Array(n + 1).join("../") + t.substr(e.length + 1);
	}
	e.relative = u;
	var d = function() {
		return !("__proto__" in Object.create(null));
	}();
	function f(e) {
		return e;
	}
	function p(e) {
		return h(e) ? "$" + e : e;
	}
	e.toSetString = d ? f : p;
	function m(e) {
		return h(e) ? e.slice(1) : e;
	}
	e.fromSetString = d ? f : m;
	function h(e) {
		if (!e) return !1;
		var t = e.length;
		if (t < 9 || e.charCodeAt(t - 1) !== 95 || e.charCodeAt(t - 2) !== 95 || e.charCodeAt(t - 3) !== 111 || e.charCodeAt(t - 4) !== 116 || e.charCodeAt(t - 5) !== 111 || e.charCodeAt(t - 6) !== 114 || e.charCodeAt(t - 7) !== 112 || e.charCodeAt(t - 8) !== 95 || e.charCodeAt(t - 9) !== 95) return !1;
		for (var n = t - 10; n >= 0; n--) if (e.charCodeAt(n) !== 36) return !1;
		return !0;
	}
	function g(e, t, n) {
		var r = b(e.source, t.source);
		return r !== 0 || (r = e.originalLine - t.originalLine, r !== 0) || (r = e.originalColumn - t.originalColumn, r !== 0 || n) || (r = e.generatedColumn - t.generatedColumn, r !== 0) || (r = e.generatedLine - t.generatedLine, r !== 0) ? r : b(e.name, t.name);
	}
	e.compareByOriginalPositions = g;
	function _(e, t, n) {
		var r = e.originalLine - t.originalLine;
		return r !== 0 || (r = e.originalColumn - t.originalColumn, r !== 0 || n) || (r = e.generatedColumn - t.generatedColumn, r !== 0) || (r = e.generatedLine - t.generatedLine, r !== 0) ? r : b(e.name, t.name);
	}
	e.compareByOriginalPositionsNoSource = _;
	function v(e, t, n) {
		var r = e.generatedLine - t.generatedLine;
		return r !== 0 || (r = e.generatedColumn - t.generatedColumn, r !== 0 || n) || (r = b(e.source, t.source), r !== 0) || (r = e.originalLine - t.originalLine, r !== 0) || (r = e.originalColumn - t.originalColumn, r !== 0) ? r : b(e.name, t.name);
	}
	e.compareByGeneratedPositionsDeflated = v;
	function y(e, t, n) {
		var r = e.generatedColumn - t.generatedColumn;
		return r !== 0 || n || (r = b(e.source, t.source), r !== 0) || (r = e.originalLine - t.originalLine, r !== 0) || (r = e.originalColumn - t.originalColumn, r !== 0) ? r : b(e.name, t.name);
	}
	e.compareByGeneratedPositionsDeflatedNoLine = y;
	function b(e, t) {
		return e === t ? 0 : e === null ? 1 : t === null ? -1 : e > t ? 1 : -1;
	}
	function x(e, t) {
		var n = e.generatedLine - t.generatedLine;
		return n !== 0 || (n = e.generatedColumn - t.generatedColumn, n !== 0) || (n = b(e.source, t.source), n !== 0) || (n = e.originalLine - t.originalLine, n !== 0) || (n = e.originalColumn - t.originalColumn, n !== 0) ? n : b(e.name, t.name);
	}
	e.compareByGeneratedPositionsInflated = x;
	function S(e) {
		return JSON.parse(e.replace(/^\)]}'[^\n]*\n/, ""));
	}
	e.parseSourceMapInput = S;
	function ee(e, t, n) {
		if (t ||= "", e && (e[e.length - 1] !== "/" && t[0] !== "/" && (e += "/"), t = e + t), n) {
			var r = i(n);
			if (!r) throw Error("sourceMapURL could not be parsed");
			if (r.path) {
				var o = r.path.lastIndexOf("/");
				o >= 0 && (r.path = r.path.substring(0, o + 1));
			}
			t = l(a(r), t);
		}
		return c(t);
	}
	e.computeSourceURL = ee;
})), $i = /* @__PURE__ */ o(((e) => {
	var t = Qi(), n = Object.prototype.hasOwnProperty, r = typeof Map < "u";
	function i() {
		this._array = [], this._set = r ? /* @__PURE__ */ new Map() : Object.create(null);
	}
	i.fromArray = function(e, t) {
		for (var n = new i(), r = 0, a = e.length; r < a; r++) n.add(e[r], t);
		return n;
	}, i.prototype.size = function() {
		return r ? this._set.size : Object.getOwnPropertyNames(this._set).length;
	}, i.prototype.add = function(e, i) {
		var a = r ? e : t.toSetString(e), o = r ? this.has(e) : n.call(this._set, a), s = this._array.length;
		(!o || i) && this._array.push(e), o || (r ? this._set.set(e, s) : this._set[a] = s);
	}, i.prototype.has = function(e) {
		if (r) return this._set.has(e);
		var i = t.toSetString(e);
		return n.call(this._set, i);
	}, i.prototype.indexOf = function(e) {
		if (r) {
			var i = this._set.get(e);
			if (i >= 0) return i;
		} else {
			var a = t.toSetString(e);
			if (n.call(this._set, a)) return this._set[a];
		}
		throw Error("\"" + e + "\" is not in the set.");
	}, i.prototype.at = function(e) {
		if (e >= 0 && e < this._array.length) return this._array[e];
		throw Error("No element indexed by " + e);
	}, i.prototype.toArray = function() {
		return this._array.slice();
	}, e.ArraySet = i;
})), ea = /* @__PURE__ */ o(((e) => {
	var t = Qi();
	function n(e, n) {
		var r = e.generatedLine, i = n.generatedLine, a = e.generatedColumn, o = n.generatedColumn;
		return i > r || i == r && o >= a || t.compareByGeneratedPositionsInflated(e, n) <= 0;
	}
	function r() {
		this._array = [], this._sorted = !0, this._last = {
			generatedLine: -1,
			generatedColumn: 0
		};
	}
	r.prototype.unsortedForEach = function(e, t) {
		this._array.forEach(e, t);
	}, r.prototype.add = function(e) {
		n(this._last, e) ? (this._last = e, this._array.push(e)) : (this._sorted = !1, this._array.push(e));
	}, r.prototype.toArray = function() {
		return this._sorted ||= (this._array.sort(t.compareByGeneratedPositionsInflated), !0), this._array;
	}, e.MappingList = r;
})), ta = (/* @__PURE__ */ o(((e) => {
	var t = Zi(), n = Qi(), r = $i().ArraySet, i = ea().MappingList;
	function a(e) {
		e ||= {}, this._file = n.getArg(e, "file", null), this._sourceRoot = n.getArg(e, "sourceRoot", null), this._skipValidation = n.getArg(e, "skipValidation", !1), this._ignoreInvalidMapping = n.getArg(e, "ignoreInvalidMapping", !1), this._sources = new r(), this._names = new r(), this._mappings = new i(), this._sourcesContents = null;
	}
	a.prototype._version = 3, a.fromSourceMap = function(e, t) {
		var r = e.sourceRoot, i = new a(Object.assign(t || {}, {
			file: e.file,
			sourceRoot: r
		}));
		return e.eachMapping(function(e) {
			var t = { generated: {
				line: e.generatedLine,
				column: e.generatedColumn
			} };
			e.source != null && (t.source = e.source, r != null && (t.source = n.relative(r, t.source)), t.original = {
				line: e.originalLine,
				column: e.originalColumn
			}, e.name != null && (t.name = e.name)), i.addMapping(t);
		}), e.sources.forEach(function(t) {
			var a = t;
			r !== null && (a = n.relative(r, t)), i._sources.has(a) || i._sources.add(a);
			var o = e.sourceContentFor(t);
			o != null && i.setSourceContent(t, o);
		}), i;
	}, a.prototype.addMapping = function(e) {
		var t = n.getArg(e, "generated"), r = n.getArg(e, "original", null), i = n.getArg(e, "source", null), a = n.getArg(e, "name", null);
		(this._skipValidation || this._validateMapping(t, r, i, a) !== !1) && (i != null && (i = String(i), this._sources.has(i) || this._sources.add(i)), a != null && (a = String(a), this._names.has(a) || this._names.add(a)), this._mappings.add({
			generatedLine: t.line,
			generatedColumn: t.column,
			originalLine: r != null && r.line,
			originalColumn: r != null && r.column,
			source: i,
			name: a
		}));
	}, a.prototype.setSourceContent = function(e, t) {
		var r = e;
		this._sourceRoot != null && (r = n.relative(this._sourceRoot, r)), t == null ? this._sourcesContents && (delete this._sourcesContents[n.toSetString(r)], Object.keys(this._sourcesContents).length === 0 && (this._sourcesContents = null)) : (this._sourcesContents ||= Object.create(null), this._sourcesContents[n.toSetString(r)] = t);
	}, a.prototype.applySourceMap = function(e, t, i) {
		var a = t;
		if (t == null) {
			if (e.file == null) throw Error("SourceMapGenerator.prototype.applySourceMap requires either an explicit source file, or the source map's \"file\" property. Both were omitted.");
			a = e.file;
		}
		var o = this._sourceRoot;
		o != null && (a = n.relative(o, a));
		var s = new r(), c = new r();
		this._mappings.unsortedForEach(function(t) {
			if (t.source === a && t.originalLine != null) {
				var r = e.originalPositionFor({
					line: t.originalLine,
					column: t.originalColumn
				});
				r.source != null && (t.source = r.source, i != null && (t.source = n.join(i, t.source)), o != null && (t.source = n.relative(o, t.source)), t.originalLine = r.line, t.originalColumn = r.column, r.name != null && (t.name = r.name));
			}
			var l = t.source;
			l != null && !s.has(l) && s.add(l);
			var u = t.name;
			u != null && !c.has(u) && c.add(u);
		}, this), this._sources = s, this._names = c, e.sources.forEach(function(t) {
			var r = e.sourceContentFor(t);
			r != null && (i != null && (t = n.join(i, t)), o != null && (t = n.relative(o, t)), this.setSourceContent(t, r));
		}, this);
	}, a.prototype._validateMapping = function(e, t, n, r) {
		if (t && typeof t.line != "number" && typeof t.column != "number") {
			var i = "original.line and original.column are not numbers -- you probably meant to omit the original mapping entirely and only map the generated position. If so, pass null for the original mapping instead of an object with empty or null values.";
			if (this._ignoreInvalidMapping) return typeof console < "u" && console.warn && console.warn(i), !1;
			throw Error(i);
		}
		if (!(e && "line" in e && "column" in e && e.line > 0 && e.column >= 0 && !t && !n && !r) && !(e && "line" in e && "column" in e && t && "line" in t && "column" in t && e.line > 0 && e.column >= 0 && t.line > 0 && t.column >= 0 && n)) {
			var i = "Invalid mapping: " + JSON.stringify({
				generated: e,
				source: n,
				original: t,
				name: r
			});
			if (this._ignoreInvalidMapping) return typeof console < "u" && console.warn && console.warn(i), !1;
			throw Error(i);
		}
	}, a.prototype._serializeMappings = function() {
		for (var e = 0, r = 1, i = 0, a = 0, o = 0, s = 0, c = "", l, u, d, f, p = this._mappings.toArray(), m = 0, h = p.length; m < h; m++) {
			if (u = p[m], l = "", u.generatedLine !== r) {
				e = 0;
				var g = u.generatedLine - r;
				l += g === 1 ? ";" : ";".repeat(g), r = u.generatedLine;
			} else if (m > 0) {
				if (!n.compareByGeneratedPositionsInflated(u, p[m - 1])) continue;
				l += ",";
			}
			l += t.encode(u.generatedColumn - e), e = u.generatedColumn, u.source != null && (f = this._sources.indexOf(u.source), l += t.encode(f - s), s = f, l += t.encode(u.originalLine - 1 - a), a = u.originalLine - 1, l += t.encode(u.originalColumn - i), i = u.originalColumn, u.name != null && (d = this._names.indexOf(u.name), l += t.encode(d - o), o = d)), c += l;
		}
		return c;
	}, a.prototype._generateSourcesContent = function(e, t) {
		return e.map(function(e) {
			if (!this._sourcesContents) return null;
			t != null && (e = n.relative(t, e));
			var r = n.toSetString(e);
			return Object.prototype.hasOwnProperty.call(this._sourcesContents, r) ? this._sourcesContents[r] : null;
		}, this);
	}, a.prototype.toJSON = function() {
		var e = {
			version: this._version,
			sources: this._sources.toArray(),
			names: this._names.toArray(),
			mappings: this._serializeMappings()
		};
		return this._file != null && (e.file = this._file), this._sourceRoot != null && (e.sourceRoot = this._sourceRoot), this._sourcesContents && (e.sourcesContent = this._generateSourcesContent(e.sources, e.sourceRoot)), e;
	}, a.prototype.toString = function() {
		return JSON.stringify(this.toJSON());
	}, e.SourceMapGenerator = a;
})))(), na = /* @__PURE__ */ new Set([
	"Atrule",
	"Selector",
	"Declaration"
]);
function ra(e) {
	let t = new ta.SourceMapGenerator(), n = {
		line: 1,
		column: 0
	}, r = {
		line: 0,
		column: 0
	}, i = {
		line: 1,
		column: 0
	}, a = { generated: i }, o = 1, s = 0, c = !1, l = e.node;
	e.node = function(e) {
		if (e.loc && e.loc.start && na.has(e.type)) {
			let l = e.loc.start.line, u = e.loc.start.column - 1;
			(r.line !== l || r.column !== u) && (r.line = l, r.column = u, n.line = o, n.column = s, c && (c = !1, (n.line !== i.line || n.column !== i.column) && t.addMapping(a)), c = !0, t.addMapping({
				source: e.loc.source,
				original: r,
				generated: n
			}));
		}
		l.call(this, e), c && na.has(e.type) && (i.line = o, i.column = s);
	};
	let u = e.emit;
	e.emit = function(e, t, n) {
		for (let t = 0; t < e.length; t++) e.charCodeAt(t) === 10 ? (o++, s = 0) : s++;
		u(e, t, n);
	};
	let d = e.result;
	return e.result = function() {
		return c && t.addMapping(a), {
			css: d(),
			map: t
		};
	}, e;
}
// ../node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/generator/token-before.js
var ia = /* @__PURE__ */ s({
	safe: () => fa,
	spec: () => da
}), aa = 43, oa = 45, sa = (e, t) => (e === 9 && (e = t), typeof e == "string" && (e = Math.min(e.charCodeAt(0), 128) << 6), e << 1), ca = [
	[1, 1],
	[1, 2],
	[1, 7],
	[1, 8],
	[1, "-"],
	[1, 10],
	[1, 11],
	[1, 12],
	[1, 15],
	[1, 21],
	[3, 1],
	[3, 2],
	[3, 7],
	[3, 8],
	[3, "-"],
	[3, 10],
	[3, 11],
	[3, 12],
	[3, 15],
	[4, 1],
	[4, 2],
	[4, 7],
	[4, 8],
	[4, "-"],
	[4, 10],
	[4, 11],
	[4, 12],
	[4, 15],
	[12, 1],
	[12, 2],
	[12, 7],
	[12, 8],
	[12, "-"],
	[12, 10],
	[12, 11],
	[12, 12],
	[12, 15],
	["#", 1],
	["#", 2],
	["#", 7],
	["#", 8],
	["#", "-"],
	["#", 10],
	["#", 11],
	["#", 12],
	["#", 15],
	["-", 1],
	["-", 2],
	["-", 7],
	["-", 8],
	["-", "-"],
	["-", 10],
	["-", 11],
	["-", 12],
	["-", 15],
	[10, 1],
	[10, 2],
	[10, 7],
	[10, 8],
	[10, 10],
	[10, 11],
	[10, 12],
	[10, "%"],
	[10, 15],
	["@", 1],
	["@", 2],
	["@", 7],
	["@", 8],
	["@", "-"],
	["@", 15],
	[".", 10],
	[".", 11],
	[".", 12],
	["+", 10],
	["+", 11],
	["+", 12],
	["/", "*"]
], la = ca.concat([
	[1, 4],
	[12, 4],
	[4, 4],
	[3, 21],
	[3, 5],
	[3, 16],
	[11, 11],
	[11, 12],
	[11, 2],
	[11, "-"],
	[22, 1],
	[22, 2],
	[22, 11],
	[22, 12],
	[22, 4],
	[22, "-"]
]);
function ua(e) {
	let t = new Set(e.map(([e, t]) => sa(e) << 16 | sa(t)));
	return function(e, n, r) {
		let i = sa(n, r), a = r.charCodeAt(0);
		return i | (a === oa && n !== 1 && n !== 2 && n !== 15 || a === aa ? t.has((e & 65534) << 16 | a << 7) : t.has((e & 65534) << 16 | i));
	};
}
var da = ua(ca), fa = ua(la), pa = 92;
function ma(e, t) {
	if (typeof t == "function") {
		let n = null;
		e.children.forEach((e) => {
			n !== null && t.call(this, n), this.node(e), n = e;
		});
	} else e.children.forEach(this.node, this);
}
function ha(e) {
	let t = /* @__PURE__ */ new Map();
	for (let [n, r] of Object.entries(e.node)) typeof (r.generate || r) == "function" && t.set(n, r.generate || r);
	return function(e, n) {
		let r = "", i = 0, a = {
			node(e) {
				if (t.has(e.type)) t.get(e.type).call(o, e);
				else throw Error("Unknown node type: " + e.type);
			},
			tokenBefore: fa,
			token(e, t, n) {
				i = this.tokenBefore(i, e, t), !n && i & 1 && this.emit(" ", 13, !0), this.emit(t, e, !1), e === 9 && t.charCodeAt(0) === pa && this.emit("\n", 13, !0);
			},
			emit(e) {
				r += e;
			},
			result() {
				return r;
			}
		};
		n && (typeof n.decorator == "function" && (a = n.decorator(a)), n.sourceMap && (a = ra(a)), n.mode in ia && (a.tokenBefore = ia[n.mode]));
		let o = {
			node: (e) => a.node(e),
			children: ma,
			token: (e, t) => a.token(e, t),
			tokenize: (e) => Oi(e, (t, n, r) => {
				a.token(t, e.slice(n, r), n !== 0);
			})
		};
		return a.node(e), a.result();
	};
}
// ../node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/convertor/create.js
function ga(e) {
	return {
		fromPlainObject(t) {
			return e(t, { enter(e) {
				e.children && !(e.children instanceof Ai) && (e.children = new Ai().fromArray(e.children));
			} }), t;
		},
		toPlainObject(t) {
			return e(t, { leave(e) {
				e.children && e.children instanceof Ai && (e.children = e.children.toArray());
			} }), t;
		}
	};
}
// ../node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/walker/create.js
var { hasOwnProperty: _a } = Object.prototype, va = function() {};
function ya(e) {
	return typeof e == "function" ? e : va;
}
function ba(e, t) {
	return function(n, r, i) {
		n.type === t && e.call(this, n, r, i);
	};
}
function xa(e, t) {
	let n = t.structure, r = [];
	for (let e in n) {
		if (_a.call(n, e) === !1) continue;
		let t = n[e], i = {
			name: e,
			type: !1,
			nullable: !1
		};
		Array.isArray(t) || (t = [t]);
		for (let e of t) e === null ? i.nullable = !0 : typeof e == "string" ? i.type = "node" : Array.isArray(e) && (i.type = "list");
		i.type && r.push(i);
	}
	return r.length ? {
		context: t.walkContext,
		fields: r
	} : null;
}
function Sa(e) {
	let t = {};
	for (let n in e.node) if (_a.call(e.node, n)) {
		let r = e.node[n];
		if (!r.structure) throw Error("Missed `structure` field in `" + n + "` node type definition");
		t[n] = xa(n, r);
	}
	return t;
}
function Ca(e, t) {
	let n = e.fields.slice(), r = e.context, i = typeof r == "string";
	return t && n.reverse(), function(e, a, o, s) {
		let c;
		i && (c = a[r], a[r] = e);
		for (let r of n) {
			let n = e[r.name];
			if (!r.nullable || n) {
				if (r.type === "list") {
					if (t ? n.reduceRight(s, !1) : n.reduce(s, !1)) return !0;
				} else if (o(n)) return !0;
			}
		}
		i && (a[r] = c);
	};
}
function wa({ StyleSheet: e, Atrule: t, Rule: n, Block: r, DeclarationList: i }) {
	return {
		Atrule: {
			StyleSheet: e,
			Atrule: t,
			Rule: n,
			Block: r
		},
		Rule: {
			StyleSheet: e,
			Atrule: t,
			Rule: n,
			Block: r
		},
		Declaration: {
			StyleSheet: e,
			Atrule: t,
			Rule: n,
			Block: r,
			DeclarationList: i
		}
	};
}
function Ta(e) {
	let t = Sa(e), n = {}, r = {}, i = Symbol("break-walk"), a = Symbol("skip-node");
	for (let e in t) _a.call(t, e) && t[e] !== null && (n[e] = Ca(t[e], !1), r[e] = Ca(t[e], !0));
	let o = wa(n), s = wa(r), c = function(e, c) {
		function l(e, t, n) {
			let r = u.call(m, e, t, n);
			return r === i || r !== a && !!(f.hasOwnProperty(e.type) && f[e.type](e, m, l, p) || d.call(m, e, t, n) === i);
		}
		let u = va, d = va, f = n, p = (e, t, n, r) => e || l(t, n, r), m = {
			break: i,
			skip: a,
			root: e,
			stylesheet: null,
			atrule: null,
			atrulePrelude: null,
			rule: null,
			selector: null,
			block: null,
			declaration: null,
			function: null
		};
		if (typeof c == "function") u = c;
		else if (c && (u = ya(c.enter), d = ya(c.leave), c.reverse && (f = r), c.visit)) {
			if (o.hasOwnProperty(c.visit)) f = c.reverse ? s[c.visit] : o[c.visit];
			else if (!t.hasOwnProperty(c.visit)) throw Error("Bad value `" + c.visit + "` for `visit` option (should be: " + Object.keys(t).sort().join(", ") + ")");
			u = ba(u, c.visit), d = ba(d, c.visit);
		}
		if (u === va && d === va) throw Error("Neither `enter` nor `leave` walker handler is set or both aren't a function");
		l(e);
	};
	return c.break = i, c.skip = a, c.find = function(e, t) {
		let n = null;
		return c(e, function(e, r, a) {
			if (t.call(this, e, r, a)) return n = e, i;
		}), n;
	}, c.findLast = function(e, t) {
		let n = null;
		return c(e, {
			reverse: !0,
			enter(e, r, a) {
				if (t.call(this, e, r, a)) return n = e, i;
			}
		}), n;
	}, c.findAll = function(e, t) {
		let n = [];
		return c(e, function(e, r, i) {
			t.call(this, e, r, i) && n.push(e);
		}), n;
	}, c;
}
// ../node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/definition-syntax/generate.js
function Ea(e) {
	return e;
}
function Da(e) {
	let { min: t, max: n, comma: r } = e;
	return t === 0 && n === 0 ? r ? "#?" : "*" : t === 0 && n === 1 ? "?" : t === 1 && n === 0 ? r ? "#" : "+" : t === 1 && n === 1 ? "" : (r ? "#" : "") + (t === n ? "{" + t + "}" : "{" + t + "," + (n === 0 ? "" : n) + "}");
}
function Oa(e) {
	switch (e.type) {
		case "Range": return " [" + (e.min === null ? "-∞" : e.min) + "," + (e.max === null ? "∞" : e.max) + "]";
		default: throw Error("Unknown node type `" + e.type + "`");
	}
}
function ka(e, t, n, r) {
	let i = e.combinator === " " || r ? e.combinator : " " + e.combinator + " ", a = e.terms.map((e) => Aa(e, t, n, r)).join(i);
	return e.explicit || n ? (r || a[0] === "," ? "[" : "[ ") + a + (r ? "]" : " ]") : a;
}
function Aa(e, t, n, r) {
	let i;
	switch (e.type) {
		case "Group":
			i = ka(e, t, n, r) + (e.disallowEmpty ? "!" : "");
			break;
		case "Multiplier": return Aa(e.term, t, n, r) + t(Da(e), e);
		case "Boolean":
			i = "<boolean-expr[" + Aa(e.term, t, n, r) + "]>";
			break;
		case "Type":
			i = "<" + e.name + (e.opts ? t(Oa(e.opts), e.opts) : "") + ">";
			break;
		case "Property":
			i = "<'" + e.name + "'>";
			break;
		case "Keyword":
			i = e.name;
			break;
		case "AtKeyword":
			i = "@" + e.name;
			break;
		case "Function":
			i = e.name + "(";
			break;
		case "String":
		case "Token":
			i = e.value;
			break;
		case "Comma":
			i = ",";
			break;
		default: throw Error("Unknown node type `" + e.type + "`");
	}
	return t(i, e);
}
function ja(e, t) {
	let n = Ea, r = !1, i = !1;
	return typeof t == "function" ? n = t : t && (r = !!t.forceBraces, i = !!t.compact, typeof t.decorate == "function" && (n = t.decorate)), Aa(e, n, r, i);
}
// ../node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/lexer/error.js
var Ma = {
	offset: 0,
	line: 1,
	column: 1
};
function Na(e, t) {
	let n = e.tokens, r = e.longestMatch, i = r < n.length && n[r].node || null, a = i === t ? null : i, o = 0, s = 0, c = 0, l = "", u, d;
	for (let e = 0; e < n.length; e++) {
		let t = n[e].value;
		e === r && (s = t.length, o = l.length), a !== null && n[e].node === a && (e <= r ? c++ : c = 0), l += t;
	}
	return r === n.length || c > 1 ? (u = Pa(a || t, "end") || Fa(Ma, l), d = Fa(u)) : (u = Pa(a, "start") || Fa(Pa(t, "start") || Ma, l.slice(0, o)), d = Pa(a, "end") || Fa(u, l.substr(o, s))), {
		css: l,
		mismatchOffset: o,
		mismatchLength: s,
		start: u,
		end: d
	};
}
function Pa(e, t) {
	let n = e && e.loc && e.loc[t];
	return n ? "line" in n ? Fa(n) : n : null;
}
function Fa({ offset: e, line: t, column: n }, r) {
	let i = {
		offset: e,
		line: t,
		column: n
	};
	if (r) {
		let e = r.split(/\n|\r\n?|\f/);
		i.offset += r.length, i.line += e.length - 1, i.column = e.length === 1 ? i.column + r.length : e.pop().length + 1;
	}
	return i;
}
var Ia = function(e, t) {
	let n = ji("SyntaxReferenceError", e + (t ? " `" + t + "`" : ""));
	return n.reference = t, n;
}, La = function(e, t, n, r) {
	let i = ji("SyntaxMatchError", e), { css: a, mismatchOffset: o, mismatchLength: s, start: c, end: l } = Na(r, n);
	return i.rawMessage = e, i.syntax = t ? ja(t) : "<generic>", i.css = a, i.mismatchOffset = o, i.mismatchLength = s, i.message = e + "\n  syntax: " + i.syntax + "\n   value: " + (a || "<empty string>") + "\n  --------" + Array(i.mismatchOffset + 1).join("-") + "^", Object.assign(i, c), i.loc = {
		source: n && n.loc && n.loc.source || "<unknown>",
		start: c,
		end: l
	}, i;
}, Ra = /* @__PURE__ */ new Map(), za = /* @__PURE__ */ new Map(), Ba = 45, Va = Ga, Ha = Ka;
function Ua(e, t) {
	return t ||= 0, e.length - t >= 2 && e.charCodeAt(t) === Ba && e.charCodeAt(t + 1) === Ba;
}
function Wa(e, t) {
	if (t ||= 0, e.length - t >= 3 && e.charCodeAt(t) === Ba && e.charCodeAt(t + 1) !== Ba) {
		let n = e.indexOf("-", t + 2);
		if (n !== -1) return e.substring(t, n + 1);
	}
	return "";
}
function Ga(e) {
	if (Ra.has(e)) return Ra.get(e);
	let t = e.toLowerCase(), n = Ra.get(t);
	if (n === void 0) {
		let e = Ua(t, 0), r = e ? "" : Wa(t, 0);
		n = Object.freeze({
			basename: t.substr(r.length),
			name: t,
			prefix: r,
			vendor: r,
			custom: e
		});
	}
	return Ra.set(e, n), n;
}
function Ka(e) {
	if (za.has(e)) return za.get(e);
	let t = e, n = e[0];
	n === "/" ? n = e[1] === "/" ? "//" : "/" : n !== "_" && n !== "*" && n !== "$" && n !== "#" && n !== "+" && n !== "&" && (n = "");
	let r = Ua(t, n.length);
	if (!r && (t = t.toLowerCase(), za.has(t))) {
		let n = za.get(t);
		return za.set(e, n), n;
	}
	let i = r ? "" : Wa(t, n.length), a = t.substr(0, n.length + i.length), o = Object.freeze({
		basename: t.substr(a.length),
		name: t.substr(n.length),
		hack: n,
		vendor: i,
		prefix: a,
		custom: r
	});
	return za.set(e, o), o;
}
// ../node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/lexer/generic-const.js
var qa = [
	"initial",
	"inherit",
	"unset",
	"revert",
	"revert-layer"
], Ja = 43, H = 45, Ya = 110, Xa = !0, Za = !1;
function Qa(e, t) {
	return e !== null && e.type === 9 && e.value.charCodeAt(0) === t;
}
function $a(e, t, n) {
	for (; e !== null && (e.type === 13 || e.type === 25);) e = n(++t);
	return t;
}
function eo(e, t, n, r) {
	if (!e) return 0;
	let i = e.value.charCodeAt(t);
	if (i === Ja || i === H) {
		if (n) return 0;
		t++;
	}
	for (; t < e.value.length; t++) if (!L(e.value.charCodeAt(t))) return 0;
	return r + 1;
}
function to(e, t, n) {
	let r = !1, i = $a(e, t, n);
	if (e = n(i), e === null) return t;
	if (e.type !== 10) {
		if (Qa(e, Ja) || Qa(e, H)) {
			if (r = !0, i = $a(n(++i), i, n), e = n(i), e === null || e.type !== 10) return 0;
		} else return t;
	}
	if (!r) {
		let t = e.value.charCodeAt(0);
		if (t !== Ja && t !== H) return 0;
	}
	return eo(e, +!r, r, i);
}
function no(e, t) {
	let n = 0;
	if (!e) return 0;
	if (e.type === 10) return eo(e, 0, Za, n);
	if (e.type === 1 && e.value.charCodeAt(0) === H) {
		if (!ai(e.value, 1, Ya)) return 0;
		switch (e.value.length) {
			case 2: return to(t(++n), n, t);
			case 3: return e.value.charCodeAt(2) === H ? (n = $a(t(++n), n, t), e = t(n), eo(e, 0, Xa, n)) : 0;
			default: return e.value.charCodeAt(2) === H ? eo(e, 3, Xa, n) : 0;
		}
	} else if (e.type === 1 || Qa(e, Ja) && t(n + 1).type === 1) {
		if (e.type !== 1 && (e = t(++n)), e === null || !ai(e.value, 0, Ya)) return 0;
		switch (e.value.length) {
			case 1: return to(t(++n), n, t);
			case 2: return e.value.charCodeAt(1) === H ? (n = $a(t(++n), n, t), e = t(n), eo(e, 0, Xa, n)) : 0;
			default: return e.value.charCodeAt(1) === H ? eo(e, 2, Xa, n) : 0;
		}
	} else if (e.type === 12) {
		let r = e.value.charCodeAt(0), i = +(r === Ja || r === H), a = i;
		for (; a < e.value.length && L(e.value.charCodeAt(a)); a++);
		return a === i || !ai(e.value, a, Ya) ? 0 : a + 1 === e.value.length ? to(t(++n), n, t) : e.value.charCodeAt(a + 1) === H ? a + 2 === e.value.length ? (n = $a(t(++n), n, t), e = t(n), eo(e, 0, Xa, n)) : eo(e, a + 2, Xa, n) : 0;
	}
	return 0;
}
// ../node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/lexer/generic-urange.js
var ro = 43, io = 45, ao = 63, oo = 117;
function so(e, t) {
	return e !== null && e.type === 9 && e.value.charCodeAt(0) === t;
}
function co(e, t) {
	return e.value.charCodeAt(0) === t;
}
function lo(e, t, n) {
	let r = 0;
	for (let i = t; i < e.value.length; i++) {
		let a = e.value.charCodeAt(i);
		if (a === io && n && r !== 0) return lo(e, t + r + 1, !1), 6;
		if (!Hr(a) || ++r > 6) return 0;
	}
	return r;
}
function uo(e, t, n) {
	if (!e) return 0;
	for (; so(n(t), ao);) {
		if (++e > 6) return 0;
		t++;
	}
	return t;
}
function fo(e, t) {
	let n = 0;
	if (e === null || e.type !== 1 || !ai(e.value, 0, oo) || (e = t(++n), e === null)) return 0;
	if (so(e, ro)) return e = t(++n), e === null ? 0 : e.type === 1 ? uo(lo(e, 0, !0), ++n, t) : so(e, ao) ? uo(1, ++n, t) : 0;
	if (e.type === 10) {
		let r = lo(e, 1, !0);
		return r === 0 ? 0 : (e = t(++n), e === null ? n : e.type === 12 || e.type === 10 ? !co(e, io) || !lo(e, 1, !1) ? 0 : n + 1 : uo(r, n, t));
	}
	return e.type === 12 ? uo(lo(e, 1, !0), ++n, t) : 0;
}
// ../node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/lexer/generic.js
var po = [
	"calc(",
	"-moz-calc(",
	"-webkit-calc("
], mo = [
	"min(",
	"max(",
	"clamp("
], ho = [
	"round(",
	"mod(",
	"rem("
], go = [
	"sin(",
	"cos(",
	"tan("
], _o = [
	"asin(",
	"acos(",
	"atan(",
	"atan2("
], vo = [
	"pow(",
	"sqrt(",
	"log(",
	"exp(",
	"sign("
], yo = ["hypot("], bo = ["abs("], xo = [
	...po,
	...mo,
	...ho,
	...go,
	...vo,
	...yo,
	...bo
], So = [
	...po,
	...mo,
	...ho,
	...yo,
	...bo
], Co = [
	...po,
	...mo,
	...ho,
	..._o,
	...yo,
	...bo
], wo = /* @__PURE__ */ new Map([
	[2, 22],
	[21, 22],
	[19, 20],
	[23, 24]
]);
function U(e, t) {
	return t < e.length ? e.charCodeAt(t) : 0;
}
function To(e, t) {
	return oi(e, 0, e.length, t);
}
function Eo(e, t) {
	for (let n = 0; n < t.length; n++) if (To(e, t[n])) return !0;
	return !1;
}
function Do(e, t) {
	return t === e.length - 2 && U(e, t) === 92 && L(U(e, t + 1));
}
function Oo(e, t, n) {
	if (e && e.type === "Range") {
		let r = Number(n !== void 0 && n !== t.length ? t.substr(0, n) : t);
		if (isNaN(r) || e.min !== null && r < e.min && typeof e.min != "string" || e.max !== null && r > e.max && typeof e.max != "string") return !0;
	}
	return !1;
}
function ko(e, t) {
	let n = 0, r = [], i = 0;
	scan: do {
		switch (e.type) {
			case 24:
			case 22:
			case 20:
				if (e.type !== n) break scan;
				if (n = r.pop(), r.length === 0) {
					i++;
					break scan;
				}
				break;
			case 2:
			case 21:
			case 19:
			case 23: r.push(n), n = wo.get(e.type);
		}
		i++;
	} while (e = t(i));
	return i;
}
function W(e, t) {
	return function(n, r, i) {
		return n === null ? 0 : n.type === 2 && Eo(n.value, t) ? ko(n, r) : e(n, r, i);
	};
}
function G(e) {
	return function(t) {
		return t === null || t.type !== e ? 0 : 1;
	};
}
function Ao(e) {
	if (e === null || e.type !== 1) return 0;
	let t = e.value.toLowerCase();
	return Eo(t, qa) || To(t, "default") ? 0 : 1;
}
function jo(e) {
	return e === null || e.type !== 1 || U(e.value, 0) !== 45 || U(e.value, 1) !== 45 ? 0 : 1;
}
function Mo(e) {
	return !jo(e) || e.value === "--" ? 0 : 1;
}
function No(e) {
	if (e === null || e.type !== 4) return 0;
	let t = e.value.length;
	if (t !== 4 && t !== 5 && t !== 7 && t !== 9) return 0;
	for (let n = 1; n < t; n++) if (!Hr(U(e.value, n))) return 0;
	return 1;
}
function Po(e) {
	return e === null || e.type !== 4 || !Qr(U(e.value, 1), U(e.value, 2), U(e.value, 3)) ? 0 : 1;
}
function Fo(e, t) {
	if (!e) return 0;
	let n = 0, r = [], i = 0;
	scan: do {
		switch (e.type) {
			case 6:
			case 8: break scan;
			case 24:
			case 22:
			case 20:
				if (e.type !== n) break scan;
				n = r.pop();
				break;
			case 17:
				if (n === 0) break scan;
				break;
			case 9:
				if (n === 0 && e.value === "!") break scan;
				break;
			case 2:
			case 21:
			case 19:
			case 23: r.push(n), n = wo.get(e.type);
		}
		i++;
	} while (e = t(i));
	return i;
}
function Io(e, t) {
	if (!e) return 0;
	let n = 0, r = [], i = 0;
	scan: do {
		switch (e.type) {
			case 6:
			case 8: break scan;
			case 24:
			case 22:
			case 20:
				if (e.type !== n) break scan;
				n = r.pop();
				break;
			case 2:
			case 21:
			case 19:
			case 23: r.push(n), n = wo.get(e.type);
		}
		i++;
	} while (e = t(i));
	return i;
}
function Lo(e) {
	return e &&= new Set(e), function(t, n, r) {
		if (t === null || t.type !== 12) return 0;
		let i = fi(t.value, 0);
		if (e !== null) {
			let n = t.value.indexOf("\\", i), r = n === -1 || !Do(t.value, n) ? t.value.substr(i) : t.value.substring(i, n);
			if (e.has(r.toLowerCase()) === !1) return 0;
		}
		return +!Oo(r, t.value, i);
	};
}
function Ro(e, t, n) {
	return e === null || e.type !== 11 || Oo(n, e.value, e.value.length - 1) ? 0 : 1;
}
function zo(e) {
	return typeof e != "function" && (e = function() {
		return 0;
	}), function(t, n, r) {
		return t !== null && t.type === 10 && Number(t.value) === 0 ? 1 : e(t, n, r);
	};
}
function Bo(e, t, n) {
	if (e === null) return 0;
	let r = fi(e.value, 0);
	return r !== e.value.length && !Do(e.value, r) || Oo(n, e.value, r) ? 0 : 1;
}
function Vo(e, t, n) {
	if (e === null || e.type !== 10) return 0;
	let r = +(U(e.value, 0) === 43 || U(e.value, 0) === 45);
	for (; r < e.value.length; r++) if (!L(U(e.value, r))) return 0;
	return +!Oo(n, e.value, r);
}
var Ho = {
	"ident-token": G(1),
	"function-token": G(2),
	"at-keyword-token": G(3),
	"hash-token": G(4),
	"string-token": G(5),
	"bad-string-token": G(6),
	"url-token": G(7),
	"bad-url-token": G(8),
	"delim-token": G(9),
	"number-token": G(10),
	"percentage-token": G(11),
	"dimension-token": G(12),
	"whitespace-token": G(13),
	"CDO-token": G(14),
	"CDC-token": G(15),
	"colon-token": G(16),
	"semicolon-token": G(17),
	"comma-token": G(18),
	"[-token": G(19),
	"]-token": G(20),
	"(-token": G(21),
	")-token": G(22),
	"{-token": G(23),
	"}-token": G(24)
}, Uo = {
	string: G(5),
	ident: G(1),
	percentage: W(Ro, So),
	zero: zo(),
	number: W(Bo, xo),
	integer: W(Vo, xo),
	"custom-ident": Ao,
	"dashed-ident": jo,
	"custom-property-name": Mo,
	"hex-color": No,
	"id-selector": Po,
	"an-plus-b": no,
	urange: fo,
	"declaration-value": Fo,
	"any-value": Io
}, Wo = [
	"length",
	"angle",
	"time",
	"frequency",
	"resolution",
	"flex",
	"decibel",
	"semitones"
];
function Go(e) {
	let { angle: t, decibel: n, frequency: r, flex: i, length: a, resolution: o, semitones: s, time: c } = e || {};
	return {
		dimension: W(Lo(null), Co),
		angle: W(Lo(t), Co),
		decibel: W(Lo(n), Co),
		frequency: W(Lo(r), Co),
		flex: W(Lo(i), Co),
		length: W(zo(Lo(a)), Co),
		resolution: W(Lo(o), Co),
		semitones: W(Lo(s), Co),
		time: W(Lo(c), Co)
	};
}
function Ko(e) {
	let t = /* @__PURE__ */ new Set();
	for (let n of Wo) if (Array.isArray(e[n])) for (let r of e[n]) t.add(r.toLowerCase());
	return function(e) {
		return e === null ? 0 : e.type === 9 && e.value === "%" || e.type === 1 && t.has(e.value.toLowerCase()) ? 1 : 0;
	};
}
function qo(e) {
	return {
		...Ho,
		...Uo,
		...Go(e),
		"attr-unit": Ko(e)
	};
}
// ../node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/lexer/units.js
var Jo = /* @__PURE__ */ s({
	angle: () => Xo,
	decibel: () => ts,
	flex: () => es,
	frequency: () => Qo,
	length: () => Yo,
	resolution: () => $o,
	semitones: () => ns,
	time: () => Zo
}), Yo = /* @__PURE__ */ "cm.mm.q.in.pt.pc.px.em.rem.ex.rex.cap.rcap.ch.rch.ic.ric.lh.rlh.vw.svw.lvw.dvw.vh.svh.lvh.dvh.vi.svi.lvi.dvi.vb.svb.lvb.dvb.vmin.svmin.lvmin.dvmin.vmax.svmax.lvmax.dvmax.cqw.cqh.cqi.cqb.cqmin.cqmax".split("."), Xo = [
	"deg",
	"grad",
	"rad",
	"turn"
], Zo = ["s", "ms"], Qo = ["hz", "khz"], $o = [
	"dpi",
	"dpcm",
	"dppx",
	"x"
], es = ["fr"], ts = ["db"], ns = ["st"];
// ../node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/definition-syntax/SyntaxError.js
function rs(e, t, n) {
	return Object.assign(ji("SyntaxError", e), {
		input: t,
		offset: n,
		rawMessage: e,
		message: e + "\n  " + t + "\n--" + Array((n || t.length) + 1).join("-") + "^"
	});
}
// ../node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/definition-syntax/scanner.js
var is = 9, as = 10, os = 12, ss = 13, cs = 32, ls = (/* @__PURE__ */ new Uint8Array(128)).map((e, t) => +!!/[a-zA-Z0-9\-]/.test(String.fromCharCode(t))), us = class {
	constructor(e) {
		this.str = e, this.pos = 0;
	}
	charCodeAt(e) {
		return e < this.str.length ? this.str.charCodeAt(e) : 0;
	}
	charCode() {
		return this.charCodeAt(this.pos);
	}
	isNameCharCode(e = this.charCode()) {
		return e < 128 && ls[e] === 1;
	}
	nextCharCode() {
		return this.charCodeAt(this.pos + 1);
	}
	nextNonWsCode(e) {
		return this.charCodeAt(this.findWsEnd(e));
	}
	skipWs() {
		this.pos = this.findWsEnd(this.pos);
	}
	findWsEnd(e) {
		for (; e < this.str.length; e++) {
			let t = this.str.charCodeAt(e);
			if (t !== ss && t !== as && t !== os && t !== cs && t !== is) break;
		}
		return e;
	}
	substringToPos(e) {
		return this.str.substring(this.pos, this.pos = e);
	}
	eat(e) {
		this.charCode() !== e && this.error("Expect `" + String.fromCharCode(e) + "`"), this.pos++;
	}
	peek() {
		return this.pos < this.str.length ? this.str.charAt(this.pos++) : "";
	}
	error(e) {
		throw new rs(e, this.str, this.pos);
	}
	scanSpaces() {
		return this.substringToPos(this.findWsEnd(this.pos));
	}
	scanWord() {
		let e = this.pos;
		for (; e < this.str.length; e++) {
			let t = this.str.charCodeAt(e);
			if (t >= 128 || ls[t] === 0) break;
		}
		return this.pos === e && this.error("Expect a keyword"), this.substringToPos(e);
	}
	scanNumber() {
		let e = this.pos;
		for (; e < this.str.length; e++) {
			let t = this.str.charCodeAt(e);
			if (t < 48 || t > 57) break;
		}
		return this.pos === e && this.error("Expect a number"), this.substringToPos(e);
	}
	scanString() {
		let e = this.str.indexOf("'", this.pos + 1);
		return e === -1 && (this.pos = this.str.length, this.error("Expect an apostrophe")), this.substringToPos(e + 1);
	}
}, ds = 9, fs = 10, ps = 12, ms = 13, hs = 32, gs = 33, _s = 35, vs = 38, ys = 39, bs = 40, xs = 41, Ss = 42, Cs = 43, ws = 44, Ts = 45, Es = 60, Ds = 62, Os = 63, ks = 64, As = 91, js = 93, Ms = 123, Ns = 124, Ps = 125, Fs = 8734, Is = {
	" ": 1,
	"&&": 2,
	"||": 3,
	"|": 4
};
function Ls(e) {
	let t = null, n = null;
	return e.eat(Ms), e.skipWs(), t = e.scanNumber(e), e.skipWs(), e.charCode() === ws ? (e.pos++, e.skipWs(), e.charCode() !== Ps && (n = e.scanNumber(e), e.skipWs())) : n = t, e.eat(Ps), {
		min: Number(t),
		max: n ? Number(n) : 0
	};
}
function Rs(e) {
	let t = null, n = !1;
	switch (e.charCode()) {
		case Ss:
			e.pos++, t = {
				min: 0,
				max: 0
			};
			break;
		case Cs:
			e.pos++, t = {
				min: 1,
				max: 0
			};
			break;
		case Os:
			e.pos++, t = {
				min: 0,
				max: 1
			};
			break;
		case _s:
			e.pos++, n = !0, e.charCode() === Ms ? t = Ls(e) : e.charCode() === Os ? (e.pos++, t = {
				min: 0,
				max: 0
			}) : t = {
				min: 1,
				max: 0
			};
			break;
		case Ms:
			t = Ls(e);
			break;
		default: return null;
	}
	return {
		type: "Multiplier",
		comma: n,
		min: t.min,
		max: t.max,
		term: null
	};
}
function zs(e, t) {
	let n = Rs(e);
	return n === null ? t : (n.term = t, e.charCode() === _s && e.charCodeAt(e.pos - 1) === Cs || e.charCode() === Os && e.charCodeAt(e.pos - 1) === Ps ? zs(e, n) : n);
}
function Bs(e) {
	let t = e.peek();
	return t === "" ? null : zs(e, {
		type: "Token",
		value: t
	});
}
function Vs(e) {
	let t;
	return e.eat(Es), e.eat(ys), t = e.scanWord(), e.eat(ys), e.eat(Ds), zs(e, {
		type: "Property",
		name: t
	});
}
function Hs(e) {
	let t = null, n = null, r = 1;
	return e.eat(As), e.charCode() === Ts && (e.peek(), r = -1), r == -1 && e.charCode() === Fs ? e.peek() : (t = r * Number(e.scanNumber(e)), e.isNameCharCode() && (t += e.scanWord())), e.skipWs(), e.eat(ws), e.skipWs(), e.charCode() === Fs ? e.peek() : (r = 1, e.charCode() === Ts && (e.peek(), r = -1), n = r * Number(e.scanNumber(e)), e.isNameCharCode() && (n += e.scanWord())), e.eat(js), {
		type: "Range",
		min: t,
		max: n
	};
}
function Us(e) {
	let t, n = null;
	if (e.eat(Es), t = e.scanWord(), t === "boolean-expr") {
		e.eat(As);
		let t = Ks(e, js);
		return e.eat(js), e.eat(Ds), zs(e, {
			type: "Boolean",
			term: t.terms.length === 1 ? t.terms[0] : t
		});
	}
	return e.charCode() === bs && e.nextCharCode() === xs && (e.pos += 2, t += "()"), e.charCodeAt(e.findWsEnd(e.pos)) === As && (e.skipWs(), n = Hs(e)), e.eat(Ds), zs(e, {
		type: "Type",
		name: t,
		opts: n
	});
}
function Ws(e) {
	let t = e.scanWord();
	return e.charCode() === bs ? (e.pos++, {
		type: "Function",
		name: t
	}) : zs(e, {
		type: "Keyword",
		name: t
	});
}
function Gs(e, t) {
	function n(e, t) {
		return {
			type: "Group",
			terms: e,
			combinator: t,
			disallowEmpty: !1,
			explicit: !1
		};
	}
	let r;
	for (t = Object.keys(t).sort((e, t) => Is[e] - Is[t]); t.length > 0;) {
		r = t.shift();
		let i = 0, a = 0;
		for (; i < e.length; i++) {
			let t = e[i];
			t.type === "Combinator" && (t.value === r ? (a === -1 && (a = i - 1), e.splice(i, 1), i--) : (a !== -1 && i - a > 1 && (e.splice(a, i - a, n(e.slice(a, i), r)), i = a + 1), a = -1));
		}
		a !== -1 && t.length && e.splice(a, i - a, n(e.slice(a, i), r));
	}
	return r;
}
function Ks(e, t = -1) {
	let n = Object.create(null), r = [], i = null, a = e.pos, o = !1;
	for (; e.charCode() !== t;) {
		let t = o ? Ks(e, xs) : Js(e);
		if (!t) break;
		if (t.type !== "Spaces") {
			if (o) {
				if (t.terms.length === 0) {
					o = !1;
					continue;
				}
				if (t.combinator === " ") {
					for (; t.terms.length > 1;) n[" "] = !0, r.push({
						type: "Combinator",
						value: " "
					}, t.terms.shift());
					t = t.terms[0];
				}
			}
			t.type === "Combinator" ? ((i === null || i.type === "Combinator") && (e.pos = a, e.error("Unexpected combinator")), n[t.value] = !0) : i !== null && i.type !== "Combinator" && (n[" "] = !0, r.push({
				type: "Combinator",
				value: " "
			})), r.push(t), i = t, a = e.pos, o = t.type === "Function";
		}
	}
	return i !== null && i.type === "Combinator" && (e.pos -= a, e.error("Unexpected combinator")), {
		type: "Group",
		terms: r,
		combinator: Gs(r, n) || " ",
		disallowEmpty: !1,
		explicit: !1
	};
}
function qs(e) {
	let t;
	return e.eat(As), t = Ks(e, js), e.eat(js), t.explicit = !0, e.charCode() === gs && (e.pos++, t.disallowEmpty = !0), t;
}
function Js(e) {
	let t = e.charCode();
	switch (t) {
		case js: break;
		case As: return zs(e, qs(e));
		case Es: return e.nextCharCode() === ys ? Vs(e) : Us(e);
		case Ns: return {
			type: "Combinator",
			value: e.substringToPos(e.pos + (e.nextCharCode() === Ns ? 2 : 1))
		};
		case vs: return e.pos++, e.eat(vs), {
			type: "Combinator",
			value: "&&"
		};
		case ws: return e.pos++, { type: "Comma" };
		case ys: return zs(e, {
			type: "String",
			value: e.scanString()
		});
		case hs:
		case ds:
		case fs:
		case ms:
		case ps: return {
			type: "Spaces",
			value: e.scanSpaces()
		};
		case ks: return t = e.nextCharCode(), e.isNameCharCode(t) ? (e.pos++, {
			type: "AtKeyword",
			name: e.scanWord()
		}) : Bs(e);
		case Ss:
		case Cs:
		case Os:
		case _s:
		case gs: break;
		case Ms:
			if (t = e.nextCharCode(), t < 48 || t > 57) return Bs(e);
			break;
		default: return e.isNameCharCode(t) ? Ws(e) : Bs(e);
	}
}
function Ys(e) {
	let t = new us(e), n = Ks(t);
	return t.pos !== e.length && t.error("Unexpected input"), n.terms.length === 1 && n.terms[0].type === "Group" ? n.terms[0] : n;
}
// ../node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/definition-syntax/walk.js
var Xs = function() {};
function Zs(e) {
	return typeof e == "function" ? e : Xs;
}
function Qs(e, t, n) {
	function r(e) {
		switch (i.call(n, e), e.type) {
			case "Group":
				e.terms.forEach(r);
				break;
			case "Multiplier":
			case "Boolean":
				r(e.term);
				break;
			case "Type":
			case "Property":
			case "Keyword":
			case "AtKeyword":
			case "Function":
			case "String":
			case "Token":
			case "Comma": break;
			default: throw Error("Unknown type: " + e.type);
		}
		a.call(n, e);
	}
	let i = Xs, a = Xs;
	if (typeof t == "function" ? i = t : t && (i = Zs(t.enter), a = Zs(t.leave)), i === Xs && a === Xs) throw Error("Neither `enter` nor `leave` walker handler is set or both aren't a function");
	r(e, n);
}
// ../node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/lexer/prepare-tokens.js
var $s = { decorator(e) {
	let t = [], n = null;
	return {
		...e,
		node(t) {
			let r = n;
			n = t, e.node.call(this, t), n = r;
		},
		emit(e, r, i) {
			t.push({
				type: r,
				value: e,
				node: i ? null : n
			});
		},
		result() {
			return t;
		}
	};
} };
function ec(e) {
	let t = [];
	return Oi(e, (n, r, i) => t.push({
		type: n,
		value: e.slice(r, i),
		node: null
	})), t;
}
function tc(e, t) {
	return typeof e == "string" ? ec(e) : t.generate(e, $s);
}
// ../node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/lexer/match-graph.js
var K = { type: "Match" }, q = { type: "Mismatch" }, nc = { type: "DisallowEmpty" }, rc = 40, ic = 41;
function J(e, t, n) {
	return t === K && n === q || e === K && t === K && n === K ? e : (e.type === "If" && e.else === q && t === K && (t = e.then, e = e.match), {
		type: "If",
		match: e,
		then: t,
		else: n
	});
}
function ac(e) {
	return e.length > 2 && e.charCodeAt(e.length - 2) === rc && e.charCodeAt(e.length - 1) === ic;
}
function oc(e) {
	return e.type === "Keyword" || e.type === "AtKeyword" || e.type === "Function" || e.type === "Type" && ac(e.name);
}
function sc(e, t = " ", n = !1) {
	return {
		type: "Group",
		terms: e,
		combinator: t,
		disallowEmpty: !1,
		explicit: n
	};
}
function cc(e, t, n = /* @__PURE__ */ new Set()) {
	if (!n.has(e)) switch (n.add(e), e.type) {
		case "If":
			e.match = cc(e.match, t, n), e.then = cc(e.then, t, n), e.else = cc(e.else, t, n);
			break;
		case "Type": return t[e.name] || e;
	}
	return e;
}
function lc(e, t, n) {
	switch (e) {
		case " ": {
			let e = K;
			for (let n = t.length - 1; n >= 0; n--) {
				let r = t[n];
				e = J(r, e, q);
			}
			return e;
		}
		case "|": {
			let e = q, n = null;
			for (let r = t.length - 1; r >= 0; r--) {
				let i = t[r];
				if (oc(i) && (n === null && r > 0 && oc(t[r - 1]) && (n = Object.create(null), e = J({
					type: "Enum",
					map: n
				}, K, e)), n !== null)) {
					let e = (ac(i.name) ? i.name.slice(0, -1) : i.name).toLowerCase();
					if (!(e in n)) {
						n[e] = i;
						continue;
					}
				}
				n = null, e = J(i, K, e);
			}
			return e;
		}
		case "&&": {
			if (t.length > 5) return {
				type: "MatchOnce",
				terms: t,
				all: !0
			};
			let n = q;
			for (let r = t.length - 1; r >= 0; r--) {
				let i = t[r], a;
				a = t.length > 1 ? lc(e, t.filter(function(e) {
					return e !== i;
				}), !1) : K, n = J(i, a, n);
			}
			return n;
		}
		case "||": {
			if (t.length > 5) return {
				type: "MatchOnce",
				terms: t,
				all: !1
			};
			let r = n ? K : q;
			for (let n = t.length - 1; n >= 0; n--) {
				let i = t[n], a;
				a = t.length > 1 ? lc(e, t.filter(function(e) {
					return e !== i;
				}), !0) : K, r = J(i, a, r);
			}
			return r;
		}
	}
}
function uc(e) {
	let t = K, n = dc(e.term);
	if (e.max === 0) n = J(n, nc, q), t = J(n, null, q), t.then = J(K, K, t), e.comma && (t.then.else = J({
		type: "Comma",
		syntax: e
	}, t, q));
	else for (let r = e.min || 1; r <= e.max; r++) e.comma && t !== K && (t = J({
		type: "Comma",
		syntax: e
	}, t, q)), t = J(n, J(K, K, t), q);
	if (e.min === 0) t = J(K, K, t);
	else for (let r = 0; r < e.min - 1; r++) e.comma && t !== K && (t = J({
		type: "Comma",
		syntax: e
	}, t, q)), t = J(n, t, q);
	return t;
}
function dc(e) {
	if (typeof e == "function") return {
		type: "Generic",
		fn: e
	};
	switch (e.type) {
		case "Group": {
			let t = lc(e.combinator, e.terms.map(dc), !1);
			return e.disallowEmpty && (t = J(t, nc, q)), t;
		}
		case "Multiplier": return uc(e);
		case "Boolean": {
			let t = dc(e.term), n = dc(sc([sc([{
				type: "Keyword",
				name: "not"
			}, {
				type: "Type",
				name: "!boolean-group"
			}]), sc([{
				type: "Type",
				name: "!boolean-group"
			}, sc([{
				type: "Multiplier",
				comma: !1,
				min: 0,
				max: 0,
				term: sc([{
					type: "Keyword",
					name: "and"
				}, {
					type: "Type",
					name: "!boolean-group"
				}])
			}, {
				type: "Multiplier",
				comma: !1,
				min: 0,
				max: 0,
				term: sc([{
					type: "Keyword",
					name: "or"
				}, {
					type: "Type",
					name: "!boolean-group"
				}])
			}], "|")])], "|")), r = dc(sc([
				{
					type: "Type",
					name: "!term"
				},
				sc([
					{
						type: "Token",
						value: "("
					},
					{
						type: "Type",
						name: "!self"
					},
					{
						type: "Token",
						value: ")"
					}
				]),
				{
					type: "Type",
					name: "general-enclosed"
				}
			], "|"));
			return cc(r, {
				"!term": t,
				"!self": n
			}), cc(n, { "!boolean-group": r }), n;
		}
		case "Type":
		case "Property": return {
			type: e.type,
			name: e.name,
			syntax: e
		};
		case "Keyword": return {
			type: e.type,
			name: e.name.toLowerCase(),
			syntax: e
		};
		case "AtKeyword": return {
			type: e.type,
			name: "@" + e.name.toLowerCase(),
			syntax: e
		};
		case "Function": return {
			type: e.type,
			name: e.name.toLowerCase() + "(",
			syntax: e
		};
		case "String": return e.value.length === 3 ? {
			type: "Token",
			value: e.value.charAt(1),
			syntax: e
		} : {
			type: e.type,
			value: e.value.substr(1, e.value.length - 2).replace(/\\'/g, "'"),
			syntax: e
		};
		case "Token": return {
			type: e.type,
			value: e.value,
			syntax: e
		};
		case "Comma": return {
			type: e.type,
			syntax: e
		};
		default: throw Error("Unknown node type:", e.type);
	}
}
function fc(e, t) {
	return typeof e == "string" && (e = Ys(e)), {
		type: "MatchGraph",
		match: dc(e),
		syntax: t || null,
		source: e
	};
}
// ../node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/lexer/match.js
var { hasOwnProperty: pc } = Object.prototype, mc = 0, hc = 1, gc = 2, _c = 3, vc = "Match", yc = "Mismatch", bc = "Maximum iteration number exceeded (please fill an issue on https://github.com/csstree/csstree/issues)", xc = 15e3, Sc = 0;
function Cc(e) {
	let t = null, n = null, r = e;
	for (; r !== null;) n = r.prev, r.prev = t, t = r, r = n;
	return t;
}
function wc(e, t) {
	if (e.length !== t.length) return !1;
	for (let n = 0; n < e.length; n++) {
		let r = t.charCodeAt(n), i = e.charCodeAt(n);
		if (i >= 65 && i <= 90 && (i |= 32), i !== r) return !1;
	}
	return !0;
}
function Tc(e) {
	return e.type === 9 && e.value !== "?";
}
function Ec(e) {
	return e === null || e.type === 18 || e.type === 2 || e.type === 21 || e.type === 19 || e.type === 23 || Tc(e);
}
function Dc(e) {
	return e === null || e.type === 22 || e.type === 20 || e.type === 24 || e.type === 9 && e.value === "/";
}
function Oc(e, t, n) {
	function r() {
		do
			v++, _ = v < e.length ? e[v] : null;
		while (_ !== null && (_.type === 13 || _.type === 25));
	}
	function i(t) {
		let n = v + t;
		return n < e.length ? e[n] : null;
	}
	function a(e, t) {
		return {
			nextState: e,
			matchStack: b,
			syntaxStack: d,
			thenStack: f,
			tokenIndex: v,
			prev: t
		};
	}
	function o(e) {
		f = {
			nextState: e,
			matchStack: b,
			syntaxStack: d,
			prev: f
		};
	}
	function s(e) {
		p = a(e, p);
	}
	function c() {
		b = {
			type: hc,
			syntax: t.syntax,
			token: _,
			prev: b
		}, r(), m = null, v > y && (y = v);
	}
	function l() {
		d = {
			syntax: t.syntax,
			opts: t.syntax.opts || d !== null && d.opts || null,
			prev: d
		}, b = {
			type: gc,
			syntax: t.syntax,
			token: b.token,
			prev: b
		};
	}
	function u() {
		b = b.type === gc ? b.prev : {
			type: _c,
			syntax: d.syntax,
			token: b.token,
			prev: b
		}, d = d.prev;
	}
	let d = null, f = null, p = null, m = null, h = 0, g = null, _ = null, v = -1, y = 0, b = {
		type: mc,
		syntax: null,
		token: null,
		prev: null
	};
	for (r(); g === null && ++h < xc;) switch (t.type) {
		case "Match":
			if (f === null) {
				if (_ !== null && (v !== e.length - 1 || _.value !== "\\0" && _.value !== "\\9")) {
					t = q;
					break;
				}
				g = vc;
				break;
			}
			if (t = f.nextState, t === nc) {
				if (f.matchStack === b) {
					t = q;
					break;
				}
				t = K;
			}
			for (; f.syntaxStack !== d;) u();
			f = f.prev;
			break;
		case "Mismatch":
			if (m !== null && m !== !1) (p === null || v > p.tokenIndex) && (p = m, m = !1);
			else if (p === null) {
				g = yc;
				break;
			}
			t = p.nextState, f = p.thenStack, d = p.syntaxStack, b = p.matchStack, v = p.tokenIndex, _ = v < e.length ? e[v] : null, p = p.prev;
			break;
		case "MatchGraph":
			t = t.match;
			break;
		case "If":
			t.else !== q && s(t.else), t.then !== K && o(t.then), t = t.match;
			break;
		case "MatchOnce":
			t = {
				type: "MatchOnceBuffer",
				syntax: t,
				index: 0,
				mask: 0
			};
			break;
		case "MatchOnceBuffer": {
			let e = t.syntax.terms;
			if (t.index === e.length) {
				if (t.mask === 0 || t.syntax.all) {
					t = q;
					break;
				}
				t = K;
				break;
			}
			if (t.mask === (1 << e.length) - 1) {
				t = K;
				break;
			}
			for (; t.index < e.length; t.index++) {
				let n = 1 << t.index;
				if ((t.mask & n) === 0) {
					s(t), o({
						type: "AddMatchOnce",
						syntax: t.syntax,
						mask: t.mask | n
					}), t = e[t.index++];
					break;
				}
			}
			break;
		}
		case "AddMatchOnce":
			t = {
				type: "MatchOnceBuffer",
				syntax: t.syntax,
				index: 0,
				mask: t.mask
			};
			break;
		case "Enum":
			if (_ !== null) {
				let e = _.value.toLowerCase();
				if (e.indexOf("\\") !== -1 && (e = e.replace(/\\[09].*$/, "")), pc.call(t.map, e)) {
					t = t.map[e];
					break;
				}
			}
			t = q;
			break;
		case "Generic": {
			let e = d === null ? null : d.opts, n = v + Math.floor(t.fn(_, i, e));
			if (!isNaN(n) && n > v) {
				for (; v < n;) c();
				t = K;
			} else t = q;
			break;
		}
		case "Type":
		case "Property": {
			let e = t.type === "Type" ? "types" : "properties", r = pc.call(n, e) ? n[e][t.name] : null;
			if (!r || !r.match) throw Error("Bad syntax reference: " + (t.type === "Type" ? "<" + t.name + ">" : "<'" + t.name + "'>"));
			if (m !== !1 && _ !== null && t.type === "Type" && (t.name === "custom-ident" && _.type === 1 || t.name === "length" && _.value === "0")) {
				m === null && (m = a(t, p)), t = q;
				break;
			}
			l(), t = r.matchRef || r.match;
			break;
		}
		case "Keyword": {
			let e = t.name;
			if (_ !== null) {
				let n = _.value;
				if (n.indexOf("\\") !== -1 && (n = n.replace(/\\[09].*$/, "")), wc(n, e)) {
					c(), t = K;
					break;
				}
			}
			t = q;
			break;
		}
		case "AtKeyword":
		case "Function":
			if (_ !== null && wc(_.value, t.name)) {
				c(), t = K;
				break;
			}
			t = q;
			break;
		case "Token":
			if (_ !== null && _.value === t.value) {
				c(), t = K;
				break;
			}
			t = q;
			break;
		case "Comma":
			_ !== null && _.type === 18 ? Ec(b.token) ? t = q : (c(), t = Dc(_) ? q : K) : t = Ec(b.token) || Dc(_) ? K : q;
			break;
		case "String":
			let r = "", h = v;
			for (; h < e.length && r.length < t.value.length; h++) r += e[h].value;
			if (wc(r, t.value)) {
				for (; v < h;) c();
				t = K;
			} else t = q;
			break;
		default: throw Error("Unknown node type: " + t.type);
	}
	switch (Sc += h, g) {
		case null:
			console.warn("[csstree-match] BREAK after 15000 iterations"), g = bc, b = null;
			break;
		case vc:
			for (; d !== null;) u();
			break;
		default: b = null;
	}
	return {
		tokens: e,
		reason: g,
		iterations: h,
		match: b,
		longestMatch: y
	};
}
function kc(e, t, n) {
	let r = Oc(e, t, n || {});
	if (r.match === null) return r;
	let i = r.match, a = r.match = {
		syntax: t.syntax || null,
		match: []
	}, o = [a];
	for (i = Cc(i).prev; i !== null;) {
		switch (i.type) {
			case gc:
				a.match.push(a = {
					syntax: i.syntax,
					match: []
				}), o.push(a);
				break;
			case _c:
				o.pop(), a = o[o.length - 1];
				break;
			default: a.match.push({
				syntax: i.syntax || null,
				token: i.token.value,
				node: i.token.node
			});
		}
		i = i.prev;
	}
	return r;
}
// ../node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/lexer/trace.js
var Ac = /* @__PURE__ */ s({
	getTrace: () => jc,
	isKeyword: () => Pc,
	isProperty: () => Nc,
	isType: () => Mc
});
function jc(e) {
	function t(e) {
		return e === null ? !1 : e.type === "Type" || e.type === "Property" || e.type === "Keyword";
	}
	function n(i) {
		if (Array.isArray(i.match)) {
			for (let e = 0; e < i.match.length; e++) if (n(i.match[e])) return t(i.syntax) && r.unshift(i.syntax), !0;
		} else if (i.node === e) return r = t(i.syntax) ? [i.syntax] : [], !0;
		return !1;
	}
	let r = null;
	return this.matched !== null && n(this.matched), r;
}
function Mc(e, t) {
	return Fc(this, e, (e) => e.type === "Type" && e.name === t);
}
function Nc(e, t) {
	return Fc(this, e, (e) => e.type === "Property" && e.name === t);
}
function Pc(e) {
	return Fc(this, e, (e) => e.type === "Keyword");
}
function Fc(e, t, n) {
	let r = jc.call(e, t);
	return r !== null && r.some(n);
}
// ../node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/lexer/search.js
function Ic(e) {
	return "node" in e ? e.node : Ic(e.match[0]);
}
function Lc(e) {
	return "node" in e ? e.node : Lc(e.match[e.match.length - 1]);
}
function Rc(e, t, n, r, i) {
	function a(n) {
		if (n.syntax !== null && n.syntax.type === r && n.syntax.name === i) {
			let r = Ic(n), i = Lc(n);
			e.syntax.walk(t, function(e, t, n) {
				if (e === r) {
					let e = new Ai();
					do {
						if (e.appendData(t.data), t.data === i) break;
						t = t.next;
					} while (t !== null);
					o.push({
						parent: n,
						nodes: e
					});
				}
			});
		}
		Array.isArray(n.match) && n.match.forEach(a);
	}
	let o = [];
	return n.matched !== null && a(n.matched), o;
}
// ../node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/lexer/structure.js
var { hasOwnProperty: zc } = Object.prototype;
function Bc(e) {
	return typeof e == "number" && isFinite(e) && Math.floor(e) === e && e >= 0;
}
function Vc(e) {
	return !!e && Bc(e.offset) && Bc(e.line) && Bc(e.column);
}
function Hc(e, t) {
	return function(n, r) {
		if (!n || n.constructor !== Object) return r(n, "Type of node should be an Object");
		for (let i in n) {
			let a = !0;
			if (zc.call(n, i) !== !1) {
				if (i === "type") n.type !== e && r(n, "Wrong node type `" + n.type + "`, expected `" + e + "`");
				else if (i === "loc") {
					if (n.loc === null) continue;
					if (n.loc && n.loc.constructor === Object) {
						if (typeof n.loc.source != "string") i += ".source";
						else if (!Vc(n.loc.start)) i += ".start";
						else if (!Vc(n.loc.end)) i += ".end";
						else continue;
					}
					a = !1;
				} else if (t.hasOwnProperty(i)) {
					a = !1;
					for (let e = 0; !a && e < t[i].length; e++) {
						let r = t[i][e];
						switch (r) {
							case String:
								a = typeof n[i] == "string";
								break;
							case Boolean:
								a = typeof n[i] == "boolean";
								break;
							case null:
								a = n[i] === null;
								break;
							default: typeof r == "string" ? a = n[i] && n[i].type === r : Array.isArray(r) && (a = n[i] instanceof Ai);
						}
					}
				} else r(n, "Unknown field `" + i + "` for " + e + " node type");
				a || r(n, "Bad value for `" + e + "." + i + "`");
			}
		}
		for (let i in t) zc.call(t, i) && zc.call(n, i) === !1 && r(n, "Field `" + e + "." + i + "` is missed");
	};
}
function Uc(e, t) {
	let n = [];
	for (let r = 0; r < e.length; r++) {
		let i = e[r];
		if (i === String || i === Boolean) n.push(i.name.toLowerCase());
		else if (i === null) n.push("null");
		else if (typeof i == "string") n.push(i);
		else if (Array.isArray(i)) n.push("List<" + (Uc(i, t) || "any") + ">");
		else throw Error("Wrong value `" + i + "` in `" + t + "` structure definition");
	}
	return n.join(" | ");
}
function Wc(e, t) {
	let n = t.structure, r = {
		type: String,
		loc: !0
	}, i = { type: "\"" + e + "\"" };
	for (let t in n) zc.call(n, t) !== !1 && (i[t] = Uc(r[t] = Array.isArray(n[t]) ? n[t].slice() : [n[t]], e + "." + t));
	return {
		docs: i,
		check: Hc(e, r)
	};
}
function Gc(e) {
	let t = {};
	if (e.node) {
		for (let n in e.node) if (zc.call(e.node, n)) {
			let r = e.node[n];
			if (r.structure) t[n] = Wc(n, r);
			else throw Error("Missed `structure` field in `" + n + "` node type definition");
		}
	}
	return t;
}
// ../node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/lexer/Lexer.js
function Kc(e, t, n) {
	let r = {};
	for (let i in e) e[i].syntax && (r[i] = n ? e[i].syntax : ja(e[i].syntax, { compact: t }));
	return r;
}
function qc(e, t, n) {
	let r = {};
	for (let [i, a] of Object.entries(e)) r[i] = {
		prelude: a.prelude && (n ? a.prelude.syntax : ja(a.prelude.syntax, { compact: t })),
		descriptors: a.descriptors && Kc(a.descriptors, t, n)
	};
	return r;
}
function Jc(e) {
	for (let t = 0; t < e.length; t++) if (e[t].value.toLowerCase() === "var(") return !0;
	return !1;
}
function Yc(e) {
	let t = e.terms[0];
	return e.explicit === !1 && e.terms.length === 1 && t.type === "Multiplier" && t.comma === !0;
}
function Y(e, t, n) {
	return {
		matched: e,
		iterations: n,
		error: t,
		...Ac
	};
}
function Xc(e, t, n, r) {
	let i = tc(n, e.syntax), a;
	return Jc(i) ? Y(null, /* @__PURE__ */ Error("Matching for a tree with var() is not supported")) : (r && (a = kc(i, e.cssWideKeywordsSyntax, e)), (!r || !a.match) && (a = kc(i, t.match, e), !a.match) ? Y(null, new La(a.reason, t.syntax, n, a), a.iterations) : Y(a.match, null, a.iterations));
}
var Zc = class {
	constructor(e, t, n) {
		if (this.cssWideKeywords = qa, this.syntax = t, this.generic = !1, this.units = { ...Jo }, this.atrules = Object.create(null), this.properties = Object.create(null), this.types = Object.create(null), this.structure = n || Gc(e), e) {
			if (e.cssWideKeywords && (this.cssWideKeywords = e.cssWideKeywords), e.units) for (let t of Object.keys(Jo)) Array.isArray(e.units[t]) && (this.units[t] = e.units[t]);
			if (e.types) for (let [t, n] of Object.entries(e.types)) this.addType_(t, n);
			if (e.generic) {
				this.generic = !0;
				for (let [e, t] of Object.entries(qo(this.units))) this.addType_(e, t);
			}
			if (e.atrules) for (let [t, n] of Object.entries(e.atrules)) this.addAtrule_(t, n);
			if (e.properties) for (let [t, n] of Object.entries(e.properties)) this.addProperty_(t, n);
		}
		this.cssWideKeywordsSyntax = fc(this.cssWideKeywords.join(" |  "));
	}
	checkStructure(e) {
		function t(e, t) {
			r.push({
				node: e,
				message: t
			});
		}
		let n = this.structure, r = [];
		return this.syntax.walk(e, function(e) {
			n.hasOwnProperty(e.type) ? n[e.type].check(e, t) : t(e, "Unknown node type `" + e.type + "`");
		}), r.length ? r : !1;
	}
	createDescriptor(e, t, n, r = null) {
		let i = {
			type: t,
			name: n
		}, a = {
			type: t,
			name: n,
			parent: r,
			serializable: typeof e == "string" || e && typeof e.type == "string",
			syntax: null,
			match: null,
			matchRef: null
		};
		return typeof e == "function" ? a.match = fc(e, i) : (typeof e == "string" ? Object.defineProperty(a, "syntax", { get() {
			return Object.defineProperty(a, "syntax", { value: Ys(e) }), a.syntax;
		} }) : a.syntax = e, Object.defineProperty(a, "match", { get() {
			return Object.defineProperty(a, "match", { value: fc(a.syntax, i) }), a.match;
		} }), t === "Property" && Object.defineProperty(a, "matchRef", { get() {
			let e = a.syntax, t = Yc(e) ? fc({
				...e,
				terms: [e.terms[0].term]
			}, i) : null;
			return Object.defineProperty(a, "matchRef", { value: t }), t;
		} })), a;
	}
	addAtrule_(e, t) {
		t && (this.atrules[e] = {
			type: "Atrule",
			name: e,
			prelude: t.prelude ? this.createDescriptor(t.prelude, "AtrulePrelude", e) : null,
			descriptors: t.descriptors ? Object.keys(t.descriptors).reduce((n, r) => (n[r] = this.createDescriptor(t.descriptors[r], "AtruleDescriptor", r, e), n), Object.create(null)) : null
		});
	}
	addProperty_(e, t) {
		t && (this.properties[e] = this.createDescriptor(t, "Property", e));
	}
	addType_(e, t) {
		t && (this.types[e] = this.createDescriptor(t, "Type", e));
	}
	checkAtruleName(e) {
		if (!this.getAtrule(e)) return new Ia("Unknown at-rule", "@" + e);
	}
	checkAtrulePrelude(e, t) {
		let n = this.checkAtruleName(e);
		if (n) return n;
		let r = this.getAtrule(e);
		if (!r.prelude && t) return /* @__PURE__ */ SyntaxError("At-rule `@" + e + "` should not contain a prelude");
		if (r.prelude && !t && !Xc(this, r.prelude, "", !1).matched) return /* @__PURE__ */ SyntaxError("At-rule `@" + e + "` should contain a prelude");
	}
	checkAtruleDescriptorName(e, t) {
		let n = this.checkAtruleName(e);
		if (n) return n;
		let r = this.getAtrule(e), i = Va(t);
		if (!r.descriptors) return /* @__PURE__ */ SyntaxError("At-rule `@" + e + "` has no known descriptors");
		if (!r.descriptors[i.name] && !r.descriptors[i.basename]) return new Ia("Unknown at-rule descriptor", t);
	}
	checkPropertyName(e) {
		if (!this.getProperty(e)) return new Ia("Unknown property", e);
	}
	matchAtrulePrelude(e, t) {
		let n = this.checkAtrulePrelude(e, t);
		if (n) return Y(null, n);
		let r = this.getAtrule(e);
		return r.prelude ? Xc(this, r.prelude, t || "", !1) : Y(null, null);
	}
	matchAtruleDescriptor(e, t, n) {
		let r = this.checkAtruleDescriptorName(e, t);
		if (r) return Y(null, r);
		let i = this.getAtrule(e), a = Va(t);
		return Xc(this, i.descriptors[a.name] || i.descriptors[a.basename], n, !1);
	}
	matchDeclaration(e) {
		return e.type === "Declaration" ? this.matchProperty(e.property, e.value) : Y(null, /* @__PURE__ */ Error("Not a Declaration node"));
	}
	matchProperty(e, t) {
		if (Ha(e).custom) return Y(null, /* @__PURE__ */ Error("Lexer matching doesn't applicable for custom properties"));
		let n = this.checkPropertyName(e);
		return n ? Y(null, n) : Xc(this, this.getProperty(e), t, !0);
	}
	matchType(e, t) {
		let n = this.getType(e);
		return n ? Xc(this, n, t, !1) : Y(null, new Ia("Unknown type", e));
	}
	match(e, t) {
		return typeof e != "string" && (!e || !e.type) ? Y(null, new Ia("Bad syntax")) : (typeof e != "string" && e.match || (e = this.createDescriptor(e, "Type", "anonymous")), Xc(this, e, t, !1));
	}
	findValueFragments(e, t, n, r) {
		return Rc(this, t, this.matchProperty(e, t), n, r);
	}
	findDeclarationValueFragments(e, t, n) {
		return Rc(this, e.value, this.matchDeclaration(e), t, n);
	}
	findAllFragments(e, t, n) {
		let r = [];
		return this.syntax.walk(e, {
			visit: "Declaration",
			enter: (e) => {
				r.push.apply(r, this.findDeclarationValueFragments(e, t, n));
			}
		}), r;
	}
	getAtrule(e, t = !0) {
		let n = Va(e);
		return (n.vendor && t ? this.atrules[n.name] || this.atrules[n.basename] : this.atrules[n.name]) || null;
	}
	getAtrulePrelude(e, t = !0) {
		let n = this.getAtrule(e, t);
		return n && n.prelude || null;
	}
	getAtruleDescriptor(e, t) {
		return this.atrules.hasOwnProperty(e) && this.atrules.declarators && this.atrules[e].declarators[t] || null;
	}
	getProperty(e, t = !0) {
		let n = Ha(e);
		return (n.vendor && t ? this.properties[n.name] || this.properties[n.basename] : this.properties[n.name]) || null;
	}
	getType(e) {
		return hasOwnProperty.call(this.types, e) ? this.types[e] : null;
	}
	validate() {
		function e(e, t) {
			return t ? `<${e}>` : `<'${e}'>`;
		}
		function t(a, o, s, c) {
			if (s.has(o)) return s.get(o);
			s.set(o, !1), c.syntax !== null && Qs(c.syntax, function(c) {
				if (c.type !== "Type" && c.type !== "Property") return;
				let l = c.type === "Type" ? a.types : a.properties, u = c.type === "Type" ? r : i;
				hasOwnProperty.call(l, c.name) ? t(a, c.name, u, l[c.name]) && (n.push(`${e(o, s === r)} used broken syntax definition ${e(c.name, c.type === "Type")}`), s.set(o, !0)) : (n.push(`${e(o, s === r)} used missed syntax definition ${e(c.name, c.type === "Type")}`), s.set(o, !0));
			}, this);
		}
		let n = [], r = /* @__PURE__ */ new Map(), i = /* @__PURE__ */ new Map();
		for (let e in this.types) t(this, e, r, this.types[e]);
		for (let e in this.properties) t(this, e, i, this.properties[e]);
		let a = [...r.keys()].filter((e) => r.get(e)), o = [...i.keys()].filter((e) => i.get(e));
		return a.length || o.length ? {
			errors: n,
			types: a,
			properties: o
		} : null;
	}
	dump(e, t) {
		return {
			generic: this.generic,
			cssWideKeywords: this.cssWideKeywords,
			units: this.units,
			types: Kc(this.types, !t, e),
			properties: Kc(this.properties, !t, e),
			atrules: qc(this.atrules, !t, e)
		};
	}
	toString() {
		return JSON.stringify(this.dump());
	}
};
// ../node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/config/mix.js
function Qc(e, t) {
	return typeof t == "string" && /^\s*\|/.test(t) ? typeof e == "string" ? e + t : t.replace(/^\s*\|\s*/, "") : t || null;
}
function $c(e, t) {
	let n = Object.create(null);
	for (let r of Object.keys(e)) t.includes(r) && (n[r] = e[r]);
	return n;
}
function el(e, t, n) {
	let r = { ...e };
	for (let [e, i] of Object.entries(t)) r[e] = {
		...r[e],
		...n ? $c(i, n) : i
	};
	return r;
}
function tl(e, t) {
	let n = { ...e };
	for (let [r, i] of Object.entries(t)) switch (r) {
		case "generic":
			n[r] = !!i;
			break;
		case "cssWideKeywords":
			n[r] = e[r] ? [...e[r], ...i] : i || [];
			break;
		case "units":
			n[r] = { ...e[r] };
			for (let [e, t] of Object.entries(i)) n[r][e] = Array.isArray(t) ? t : [];
			break;
		case "atrules":
			n[r] = { ...e[r] };
			for (let [e, t] of Object.entries(i)) {
				let i = n[r][e] || {}, a = n[r][e] = {
					prelude: i.prelude || null,
					descriptors: { ...i.descriptors }
				};
				if (t) {
					a.prelude = t.prelude ? Qc(a.prelude, t.prelude) : a.prelude || null;
					for (let [e, n] of Object.entries(t.descriptors || {})) a.descriptors[e] = n ? Qc(a.descriptors[e], n) : null;
					Object.keys(a.descriptors).length || (a.descriptors = null);
				}
			}
			break;
		case "types":
		case "properties":
			n[r] = { ...e[r] };
			for (let [e, t] of Object.entries(i)) n[r][e] = Qc(n[r][e], t);
			break;
		case "parseContext":
			n[r] = {
				...e[r],
				...i
			};
			break;
		case "scope":
		case "features":
			n[r] = el(e[r], i);
			break;
		case "atrule":
		case "pseudo":
			n[r] = el(e[r], i, ["parse"]);
			break;
		case "node": n[r] = el(e[r], i, [
			"name",
			"structure",
			"parse",
			"generate",
			"walkContext"
		]);
	}
	return n;
}
// ../node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/create.js
function nl(e) {
	let t = Yi(e), n = Ta(e), r = ha(e), { fromPlainObject: i, toPlainObject: a } = ga(n), o = {
		lexer: null,
		createLexer: (e) => new Zc(e, o, o.lexer.structure),
		tokenize: Oi,
		parse: t,
		generate: r,
		walk: n,
		find: n.find,
		findLast: n.findLast,
		findAll: n.findAll,
		fromPlainObject: i,
		toPlainObject: a,
		fork(t) {
			let n = tl({}, e);
			return nl(typeof t == "function" ? t(n) : tl(n, t));
		}
	};
	return o.lexer = new Zc({
		generic: e.generic,
		cssWideKeywords: e.cssWideKeywords,
		units: e.units,
		types: e.types,
		atrules: e.atrules,
		properties: e.properties,
		node: e.node
	}, o), o;
}
var rl = (e) => nl(tl({}, e)), il = {
	generic: !0,
	cssWideKeywords: [
		"initial",
		"inherit",
		"unset",
		"revert",
		"revert-layer"
	],
	units: {
		angle: [
			"deg",
			"grad",
			"rad",
			"turn"
		],
		decibel: ["db"],
		flex: ["fr"],
		frequency: ["hz", "khz"],
		length: /* @__PURE__ */ "cm.mm.q.in.pt.pc.px.em.rem.ex.rex.cap.rcap.ch.rch.ic.ric.lh.rlh.vw.svw.lvw.dvw.vh.svh.lvh.dvh.vi.svi.lvi.dvi.vb.svb.lvb.dvb.vmin.svmin.lvmin.dvmin.vmax.svmax.lvmax.dvmax.cqw.cqh.cqi.cqb.cqmin.cqmax".split("."),
		resolution: [
			"dpi",
			"dpcm",
			"dppx",
			"x"
		],
		semitones: ["st"],
		time: ["s", "ms"]
	},
	types: {
		"abs()": "abs( <calc-sum> )",
		"absolute-size": "xx-small|x-small|small|medium|large|x-large|xx-large|xxx-large",
		"acos()": "acos( <calc-sum> )",
		"alpha-value": "<number>|<percentage>",
		"an+b": "odd|even|<integer>|<n-dimension>|'+'? † n|-n|<ndashdigit-dimension>|'+'? † <ndashdigit-ident>|<dashndashdigit-ident>|<n-dimension> <signed-integer>|'+'? † n <signed-integer>|-n <signed-integer>|<ndash-dimension> <signless-integer>|'+'? † n- <signless-integer>|-n- <signless-integer>|<n-dimension> ['+'|'-'] <signless-integer>|'+'? † n ['+'|'-'] <signless-integer>|-n ['+'|'-'] <signless-integer>",
		"anchor()": "anchor( <anchor-name>?&&<anchor-side> , <length-percentage>? )",
		"anchor-name": "<dashed-ident>",
		"anchor-side": "inside|outside|top|left|right|bottom|start|end|self-start|self-end|<percentage>|center",
		"anchor-size": "width|height|block|inline|self-block|self-inline",
		"anchor-size()": "anchor-size( [<anchor-name>||<anchor-size>]? , <length-percentage>? )",
		"angle-percentage": "<angle>|<percentage>",
		"angular-color-hint": "<angle-percentage>|<zero>",
		"angular-color-stop": "<color> <color-stop-angle>?",
		"angular-color-stop-list": "<angular-color-stop> , [<angular-color-hint>? , <angular-color-stop>]#?",
		"animateable-feature": "scroll-position|contents|<custom-ident>",
		"animation-action": "none|play|play-once|play-forwards|play-backwards|pause|reset|replay",
		"asin()": "asin( <calc-sum> )",
		"atan()": "atan( <calc-sum> )",
		"atan2()": "atan2( <calc-sum> , <calc-sum> )",
		attachment: "scroll|fixed|local",
		"attr()": "attr( <attr-name> <attr-type>? , <declaration-value>? )",
		"attr-matcher": "['~'|'|'|'^'|'$'|'*']? '='",
		"attr-modifier": "i|s",
		"attr-type": "type( <syntax> )|raw-string|number|<attr-unit>",
		"attribute-selector": "'[' <wq-name> ']'|'[' <wq-name> <attr-matcher> [<string-token>|<ident-token>] <attr-modifier>? ']'",
		"auto-repeat": "repeat( [auto-fill|auto-fit] , [<line-names>? <fixed-size>]+ <line-names>? )",
		"auto-track-list": "[<line-names>? [<fixed-size>|<fixed-repeat>]]* <line-names>? <auto-repeat> [<line-names>? [<fixed-size>|<fixed-repeat>]]* <line-names>?",
		axis: "block|inline|x|y",
		"baseline-position": "[first|last]? baseline",
		"basic-shape": "<inset()>|<xywh()>|<rect()>|<circle()>|<ellipse()>|<polygon()>|<path()>",
		"basic-shape-rect": "<inset()>|<rect()>|<xywh()>",
		"bg-clip": "<visual-box>|border-area|text",
		"bg-image": "<image>|none",
		"bg-layer": "<bg-image>||<bg-position> [/ <bg-size>]?||<repeat-style>||<attachment>||<visual-box>||<visual-box>",
		"bg-position": "[[left|center|right|top|bottom|<length-percentage>]|[left|center|right|<length-percentage>] [top|center|bottom|<length-percentage>]|[center|[left|right] <length-percentage>?]&&[center|[top|bottom] <length-percentage>?]]",
		"bg-size": "[<length-percentage [0,∞]>|auto]{1,2}|cover|contain",
		"blend-mode": "normal|multiply|screen|overlay|darken|lighten|color-dodge|color-burn|hard-light|soft-light|difference|exclusion|hue|saturation|color|luminosity",
		"blur()": "blur( <length>? )",
		"brightness()": "brightness( [<number>|<percentage>]? )",
		"calc()": "calc( <calc-sum> )",
		"calc-constant": "e|pi|infinity|-infinity|NaN",
		"calc-product": "<calc-value> ['*' <calc-value>|'/' <number>]*",
		"calc-size()": "calc-size( <calc-size-basis> , <calc-sum> )",
		"calc-size-basis": "<intrinsic-size-keyword>|<calc-size()>|any|<calc-sum>",
		"calc-sum": "<calc-product> [['+'|'-'] <calc-product>]*",
		"calc-value": "<number>|<dimension>|<percentage>|<calc-constant>|( <calc-sum> )",
		"cf-final-image": "<image>|<color>",
		"cf-mixing-image": "<percentage>?&&<image>",
		"circle()": "circle( <radial-size>? [at <position>]? )",
		"clamp()": "clamp( <calc-sum>#{3} )",
		"class-selector": "'.' <ident-token>",
		"clip-source": "<url>",
		color: "<color-base>|currentColor|<system-color>|<device-cmyk()>|<light-dark()>|<-non-standard-color>",
		"color()": "color( <colorspace-params> [/ [<alpha-value>|none]]? )",
		"color-base": "<hex-color>|<color-function>|<named-color>|<color-mix()>|transparent",
		"color-function": "<rgb()>|<rgba()>|<hsl()>|<hsla()>|<hwb()>|<lab()>|<lch()>|<oklab()>|<oklch()>|<color()>",
		"color-interpolation-method": "in [<rectangular-color-space>|<polar-color-space> <hue-interpolation-method>?|<custom-color-space>]",
		"color-mix()": "color-mix( <color-interpolation-method> , [<color>&&<percentage [0,100]>?]#{2} )",
		"color-stop": "<color-stop-length>|<color-stop-angle>",
		"color-stop-angle": "[<angle-percentage>|<zero>]{1,2}",
		"color-stop-length": "<length-percentage>{1,2}",
		"color-stop-list": "<linear-color-stop> , [<linear-color-hint>? , <linear-color-stop>]#?",
		"colorspace-params": "[<predefined-rgb-params>|<xyz-params>]",
		combinator: "'>'|'+'|'~'|['|' '|']",
		"common-lig-values": "[common-ligatures|no-common-ligatures]",
		"compat-auto": "searchfield|textarea|checkbox|radio|menulist|listbox|meter|progress-bar|button",
		"compat-special": "textfield|menulist-button",
		"complex-selector": "<complex-selector-unit> [<combinator>? <complex-selector-unit>]*",
		"complex-selector-list": "<complex-selector>#",
		"composite-style": "clear|copy|source-over|source-in|source-out|source-atop|destination-over|destination-in|destination-out|destination-atop|xor",
		"compositing-operator": "add|subtract|intersect|exclude",
		"compound-selector": "[<type-selector>? <subclass-selector>*]!",
		"compound-selector-list": "<compound-selector>#",
		"conic-gradient()": "conic-gradient( [<conic-gradient-syntax>] )",
		"conic-gradient-syntax": "[[[from [<angle>|<zero>]]? [at <position>]?]||<color-interpolation-method>]? , <angular-color-stop-list>",
		"container-condition": "not <query-in-parens>|<query-in-parens> [[and <query-in-parens>]*|[or <query-in-parens>]*]",
		"container-name": "<custom-ident>",
		"container-query": "not <query-in-parens>|<query-in-parens> [[and <query-in-parens>]*|[or <query-in-parens>]*]",
		"content-distribution": "space-between|space-around|space-evenly|stretch",
		"content-list": "[<string>|contents|<image>|<counter>|<quote>|<target>|<leader()>|<attr()>]+",
		"content-position": "center|start|end|flex-start|flex-end",
		"content-replacement": "<image>",
		"contextual-alt-values": "[contextual|no-contextual]",
		"contrast()": "contrast( [<number>|<percentage>]? )",
		"coord-box": "content-box|padding-box|border-box|fill-box|stroke-box|view-box",
		"corner-shape-value": "round|scoop|bevel|notch|square|squircle|<superellipse()>",
		"cos()": "cos( <calc-sum> )",
		counter: "<counter()>|<counters()>",
		"counter()": "counter( <counter-name> , <counter-style>? )",
		"counter-name": "<custom-ident>",
		"counter-style": "<counter-style-name>|symbols( )",
		"counter-style-name": "<custom-ident>",
		"counters()": "counters( <counter-name> , <string> , <counter-style>? )",
		"cross-fade()": "cross-fade( <cf-mixing-image> , <cf-final-image>? )",
		"cubic-bezier()": "cubic-bezier( [<number [0,1]> , <number>]#{2} )",
		"cubic-bezier-easing-function": "ease|ease-in|ease-out|ease-in-out|cubic-bezier( <number [0,1]> , <number> , <number [0,1]> , <number> )",
		"cursor-predefined": "auto|default|none|context-menu|help|pointer|progress|wait|cell|crosshair|text|vertical-text|alias|copy|move|no-drop|not-allowed|e-resize|n-resize|ne-resize|nw-resize|s-resize|se-resize|sw-resize|w-resize|ew-resize|ns-resize|nesw-resize|nwse-resize|col-resize|row-resize|all-scroll|zoom-in|zoom-out|grab|grabbing",
		"custom-color-space": "<dashed-ident>",
		"custom-params": "<dashed-ident> [<number>|<percentage>|none]+",
		dasharray: "[[<length-percentage>|<number>]+]#",
		"dashndashdigit-ident": "<ident-token>",
		"deprecated-system-color": "ActiveBorder|ActiveCaption|AppWorkspace|Background|ButtonHighlight|ButtonShadow|CaptionText|InactiveBorder|InactiveCaption|InactiveCaptionText|InfoBackground|InfoText|Menu|MenuText|Scrollbar|ThreeDDarkShadow|ThreeDFace|ThreeDHighlight|ThreeDLightShadow|ThreeDShadow|Window|WindowFrame|WindowText",
		"discretionary-lig-values": "[discretionary-ligatures|no-discretionary-ligatures]",
		"display-box": "contents|none",
		"display-inside": "flow|flow-root|table|flex|grid|ruby",
		"display-internal": "table-row-group|table-header-group|table-footer-group|table-row|table-cell|table-column-group|table-column|table-caption|ruby-base|ruby-text|ruby-base-container|ruby-text-container",
		"display-legacy": "inline-block|inline-list-item|inline-table|inline-flex|inline-grid",
		"display-listitem": "<display-outside>?&&[flow|flow-root]?&&list-item",
		"display-outside": "block|inline|run-in",
		"drop-shadow()": "drop-shadow( [<color>?&&<length>{2,3}] )",
		"dynamic-range-limit-mix()": "dynamic-range-limit-mix( [<'dynamic-range-limit'>&&<percentage [0,100]>]#{2,} )",
		"easing-function": "<linear-easing-function>|<cubic-bezier-easing-function>|<step-easing-function>",
		"east-asian-variant-values": "[jis78|jis83|jis90|jis04|simplified|traditional]",
		"east-asian-width-values": "[full-width|proportional-width]",
		"element()": "element( <custom-ident> , [first|start|last|first-except]? )|element( <id-selector> )",
		"ellipse()": "ellipse( <radial-size>? [at <position>]? )",
		"env()": "env( <custom-ident> , <declaration-value>? )",
		"exp()": "exp( <calc-sum> )",
		"explicit-track-list": "[<line-names>? <track-size>]+ <line-names>?",
		"family-name": "<string>|<custom-ident>+",
		"feature-tag-value": "<string> [<integer>|on|off]?",
		"feature-type": "@stylistic|@historical-forms|@styleset|@character-variant|@swash|@ornaments|@annotation",
		"feature-value-block": "<feature-type> '{' <feature-value-declaration-list> '}'",
		"feature-value-block-list": "<feature-value-block>+",
		"feature-value-declaration": "<custom-ident> : <integer>+ ;",
		"feature-value-declaration-list": "<feature-value-declaration>",
		"feature-value-name": "<custom-ident>",
		"filter-function": "<blur()>|<brightness()>|<contrast()>|<drop-shadow()>|<grayscale()>|<hue-rotate()>|<invert()>|<opacity()>|<saturate()>|<sepia()>",
		"filter-value-list": "[<filter-function>|<url>]+",
		"final-bg-layer": "<bg-image>||<bg-position> [/ <bg-size>]?||<repeat-style>||<attachment>||<visual-box>||<visual-box>||<'background-color'>",
		"fit-content()": "fit-content( <length-percentage [0,∞]> )",
		"fixed-breadth": "<length-percentage>",
		"fixed-repeat": "repeat( [<integer [1,∞]>] , [<line-names>? <fixed-size>]+ <line-names>? )",
		"fixed-size": "<fixed-breadth>|minmax( <fixed-breadth> , <track-breadth> )|minmax( <inflexible-breadth> , <fixed-breadth> )",
		"font-stretch-absolute": "normal|ultra-condensed|extra-condensed|condensed|semi-condensed|semi-expanded|expanded|extra-expanded|ultra-expanded|<percentage>",
		"font-variant-css2": "normal|small-caps",
		"font-weight-absolute": "normal|bold|<number [1,1000]>",
		"font-width-css3": "normal|ultra-condensed|extra-condensed|condensed|semi-condensed|semi-expanded|expanded|extra-expanded|ultra-expanded",
		"form-control-identifier": "select",
		"frequency-percentage": "<frequency>|<percentage>",
		"generic-complete": "serif|sans-serif|system-ui|cursive|fantasy|math|monospace",
		"general-enclosed": "[<function-token> <any-value>? )]|[( <any-value>? )]",
		"generic-family": "<generic-script-specific>|<generic-complete>|<generic-incomplete>|<-non-standard-generic-family>",
		"generic-incomplete": "ui-serif|ui-sans-serif|ui-monospace|ui-rounded",
		"geometry-box": "<shape-box>|fill-box|stroke-box|view-box",
		gradient: "<linear-gradient()>|<repeating-linear-gradient()>|<radial-gradient()>|<repeating-radial-gradient()>|<conic-gradient()>|<repeating-conic-gradient()>|<-legacy-gradient>",
		"grayscale()": "grayscale( [<number>|<percentage>]? )",
		"grid-line": "auto|<custom-ident>|[<integer>&&<custom-ident>?]|[span&&[<integer>||<custom-ident>]]",
		"historical-lig-values": "[historical-ligatures|no-historical-ligatures]",
		"hsl()": "hsl( <hue> , <percentage> , <percentage> , <alpha-value>? )|hsl( [<hue>|none] [<percentage>|<number>|none] [<percentage>|<number>|none] [/ [<alpha-value>|none]]? )",
		"hsla()": "hsla( <hue> , <percentage> , <percentage> , <alpha-value>? )|hsla( [<hue>|none] [<percentage>|<number>|none] [<percentage>|<number>|none] [/ [<alpha-value>|none]]? )",
		hue: "<number>|<angle>",
		"hue-interpolation-method": "[shorter|longer|increasing|decreasing] hue",
		"hue-rotate()": "hue-rotate( [<angle>|<zero>]? )",
		"hwb()": "hwb( [<hue>|none] [<percentage>|<number>|none] [<percentage>|<number>|none] [/ [<alpha-value>|none]]? )",
		"hypot()": "hypot( <calc-sum># )",
		image: "<url>|<image()>|<image-set()>|<element()>|<paint()>|<cross-fade()>|<gradient>",
		"image()": "image( <image-tags>? [<image-src>? , <color>?]! )",
		"image-set()": "image-set( <image-set-option># )",
		"image-set-option": "[<image>|<string>] [<resolution>||type( <string> )]",
		"image-src": "<url>|<string>",
		"image-tags": "ltr|rtl",
		"inflexible-breadth": "<length-percentage>|min-content|max-content|auto",
		"inset()": "inset( <length-percentage>{1,4} [round <'border-radius'>]? )",
		"invert()": "invert( [<number>|<percentage>]? )",
		"keyframe-block": "<keyframe-selector># { <declaration-list> }",
		"keyframe-selector": "from|to|<percentage [0,100]>|<timeline-range-name> <percentage>",
		"keyframes-name": "<custom-ident>|<string>",
		"lab()": "lab( [<percentage>|<number>|none] [<percentage>|<number>|none] [<percentage>|<number>|none] [/ [<alpha-value>|none]]? )",
		"layer()": "layer( <layer-name> )",
		"layer-name": "<ident> ['.' <ident>]*",
		"lch()": "lch( [<percentage>|<number>|none] [<percentage>|<number>|none] [<hue>|none] [/ [<alpha-value>|none]]? )",
		"leader()": "leader( <leader-type> )",
		"leader-type": "dotted|solid|space|<string>",
		"length-percentage": "<length>|<percentage>",
		"light-dark()": "light-dark( <color> , <color> )",
		"line-name-list": "[<line-names>|<name-repeat>]+",
		"line-names": "'[' <custom-ident>* ']'",
		"line-style": "none|hidden|dotted|dashed|solid|double|groove|ridge|inset|outset",
		"line-width": "<length>|thin|medium|thick",
		"linear()": "linear( [<number>&&<percentage>{0,2}]# )",
		"linear-color-hint": "<length-percentage>",
		"linear-color-stop": "<color> <color-stop-length>?",
		"linear-easing-function": "linear|<linear()>",
		"linear-gradient()": "linear-gradient( [<linear-gradient-syntax>] )",
		"linear-gradient-syntax": "[[<angle>|<zero>|to <side-or-corner>]||<color-interpolation-method>]? , <color-stop-list>",
		"log()": "log( <calc-sum> , <calc-sum>? )",
		"mask-layer": "<mask-reference>||<position> [/ <bg-size>]?||<repeat-style>||<geometry-box>||[<geometry-box>|no-clip]||<compositing-operator>||<masking-mode>",
		"mask-position": "[<length-percentage>|left|center|right] [<length-percentage>|top|center|bottom]?",
		"mask-reference": "none|<image>|<mask-source>",
		"mask-source": "<url>",
		"masking-mode": "alpha|luminance|match-source",
		"matrix()": "matrix( <number>#{6} )",
		"matrix3d()": "matrix3d( <number>#{16} )",
		"max()": "max( <calc-sum># )",
		"media-and": "<media-in-parens> [and <media-in-parens>]+",
		"media-condition": "<media-not>|<media-and>|<media-or>|<media-in-parens>",
		"media-condition-without-or": "<media-not>|<media-and>|<media-in-parens>",
		"media-feature": "( [<mf-plain>|<mf-boolean>|<mf-range>] )",
		"media-in-parens": "( <media-condition> )|<media-feature>|<general-enclosed>",
		"media-not": "not <media-in-parens>",
		"media-or": "<media-in-parens> [or <media-in-parens>]+",
		"media-query": "<media-condition>|[not|only]? <media-type> [and <media-condition-without-or>]?",
		"media-query-list": "<media-query>#",
		"media-type": "<ident>",
		"mf-boolean": "<mf-name>",
		"mf-name": "<ident>",
		"mf-plain": "<mf-name> : <mf-value>",
		"mf-range": "<mf-name> ['<'|'>']? '='? <mf-value>|<mf-value> ['<'|'>']? '='? <mf-name>|<mf-value> '<' '='? <mf-name> '<' '='? <mf-value>|<mf-value> '>' '='? <mf-name> '>' '='? <mf-value>",
		"mf-value": "<number>|<dimension>|<ident>|<ratio>",
		"min()": "min( <calc-sum># )",
		"minmax()": "minmax( [<length-percentage>|min-content|max-content|auto] , [<length-percentage>|<flex>|min-content|max-content|auto] )",
		"mod()": "mod( <calc-sum> , <calc-sum> )",
		"n-dimension": "<dimension-token>",
		"name-repeat": "repeat( [<integer [1,∞]>|auto-fill] , <line-names>+ )",
		"named-color": "aliceblue|antiquewhite|aqua|aquamarine|azure|beige|bisque|black|blanchedalmond|blue|blueviolet|brown|burlywood|cadetblue|chartreuse|chocolate|coral|cornflowerblue|cornsilk|crimson|cyan|darkblue|darkcyan|darkgoldenrod|darkgray|darkgreen|darkgrey|darkkhaki|darkmagenta|darkolivegreen|darkorange|darkorchid|darkred|darksalmon|darkseagreen|darkslateblue|darkslategray|darkslategrey|darkturquoise|darkviolet|deeppink|deepskyblue|dimgray|dimgrey|dodgerblue|firebrick|floralwhite|forestgreen|fuchsia|gainsboro|ghostwhite|gold|goldenrod|gray|green|greenyellow|grey|honeydew|hotpink|indianred|indigo|ivory|khaki|lavender|lavenderblush|lawngreen|lemonchiffon|lightblue|lightcoral|lightcyan|lightgoldenrodyellow|lightgray|lightgreen|lightgrey|lightpink|lightsalmon|lightseagreen|lightskyblue|lightslategray|lightslategrey|lightsteelblue|lightyellow|lime|limegreen|linen|magenta|maroon|mediumaquamarine|mediumblue|mediumorchid|mediumpurple|mediumseagreen|mediumslateblue|mediumspringgreen|mediumturquoise|mediumvioletred|midnightblue|mintcream|mistyrose|moccasin|navajowhite|navy|oldlace|olive|olivedrab|orange|orangered|orchid|palegoldenrod|palegreen|paleturquoise|palevioletred|papayawhip|peachpuff|peru|pink|plum|powderblue|purple|rebeccapurple|red|rosybrown|royalblue|saddlebrown|salmon|sandybrown|seagreen|seashell|sienna|silver|skyblue|slateblue|slategray|slategrey|snow|springgreen|steelblue|tan|teal|thistle|tomato|turquoise|violet|wheat|white|whitesmoke|yellow|yellowgreen",
		"namespace-prefix": "<ident>",
		"ndash-dimension": "<dimension-token>",
		"ndashdigit-dimension": "<dimension-token>",
		"ndashdigit-ident": "<ident-token>",
		"ns-prefix": "[<ident-token>|'*']? '|'",
		"number-percentage": "<number>|<percentage>",
		"numeric-figure-values": "[lining-nums|oldstyle-nums]",
		"numeric-fraction-values": "[diagonal-fractions|stacked-fractions]",
		"numeric-spacing-values": "[proportional-nums|tabular-nums]",
		"offset-path": "<ray()>|<url>|<basic-shape>",
		"oklab()": "oklab( [<percentage>|<number>|none] [<percentage>|<number>|none] [<percentage>|<number>|none] [/ [<alpha-value>|none]]? )",
		"oklch()": "oklch( [<percentage>|<number>|none] [<percentage>|<number>|none] [<hue>|none] [/ [<alpha-value>|none]]? )",
		"opacity()": "opacity( [<number>|<percentage>]? )",
		"opacity-value": "<number>|<percentage>",
		"outline-line-style": "none|dotted|dashed|solid|double|groove|ridge|inset|outset",
		"outline-radius": "<length>|<percentage>",
		"overflow-position": "unsafe|safe",
		"page-body": "<declaration>? [; <page-body>]?|<page-margin-box> <page-body>",
		"page-margin-box": "<page-margin-box-type> '{' <declaration-list> '}'",
		"page-margin-box-type": "@top-left-corner|@top-left|@top-center|@top-right|@top-right-corner|@bottom-left-corner|@bottom-left|@bottom-center|@bottom-right|@bottom-right-corner|@left-top|@left-middle|@left-bottom|@right-top|@right-middle|@right-bottom",
		"page-selector": "<pseudo-page>+|<ident> <pseudo-page>*",
		"page-selector-list": "[<page-selector>#]?",
		"page-size": "A5|A4|A3|B5|B4|JIS-B5|JIS-B4|letter|legal|ledger",
		paint: "none|<color>|<url> [none|<color>]?|context-fill|context-stroke",
		"paint()": "paint( <ident> , <declaration-value>? )",
		"paint-box": "<visual-box>|fill-box|stroke-box",
		"palette-identifier": "<dashed-ident>",
		"palette-mix()": "palette-mix( <color-interpolation-method> , [[normal|light|dark|<palette-identifier>|<palette-mix()>]&&<percentage [0,100]>?]#{2} )",
		"path()": "path( <'fill-rule'>? , <string> )",
		"perspective()": "perspective( [<length [0,∞]>|none] )",
		"polar-color-space": "hsl|hwb|lch|oklch",
		"polygon()": "polygon( <'fill-rule'>? , [<length-percentage> <length-percentage>]# )",
		position: "[[left|center|right]||[top|center|bottom]|[left|center|right|<length-percentage>] [top|center|bottom|<length-percentage>]?|[[left|right] <length-percentage>]&&[[top|bottom] <length-percentage>]]",
		"position-area": "[[left|center|right|span-left|span-right|x-start|x-end|span-x-start|span-x-end|x-self-start|x-self-end|span-x-self-start|span-x-self-end|span-all]||[top|center|bottom|span-top|span-bottom|y-start|y-end|span-y-start|span-y-end|y-self-start|y-self-end|span-y-self-start|span-y-self-end|span-all]|[block-start|center|block-end|span-block-start|span-block-end|span-all]||[inline-start|center|inline-end|span-inline-start|span-inline-end|span-all]|[self-block-start|center|self-block-end|span-self-block-start|span-self-block-end|span-all]||[self-inline-start|center|self-inline-end|span-self-inline-start|span-self-inline-end|span-all]|[start|center|end|span-start|span-end|span-all]{1,2}|[self-start|center|self-end|span-self-start|span-self-end|span-all]{1,2}]",
		"pow()": "pow( <calc-sum> , <calc-sum> )",
		"predefined-rgb": "srgb|srgb-linear|display-p3|display-p3-linear|a98-rgb|prophoto-rgb|rec2020",
		"predefined-rgb-params": "<predefined-rgb> [<number>|<percentage>|none]{3}",
		"pseudo-class-selector": "':' <ident-token>|':' <function-token> <any-value> ')'",
		"pseudo-element-selector": "':' <pseudo-class-selector>|<legacy-pseudo-element-selector>",
		"pseudo-page": ": [left|right|first|blank]",
		"query-in-parens": "( <container-condition> )|( <size-feature> )|style( <style-query> )|<general-enclosed>",
		quote: "open-quote|close-quote|no-open-quote|no-close-quote",
		"radial-extent": "closest-corner|closest-side|farthest-corner|farthest-side",
		"radial-gradient()": "radial-gradient( [<radial-gradient-syntax>] )",
		"radial-gradient-syntax": "[[[<radial-shape>||<radial-size>]? [at <position>]?]||<color-interpolation-method>]? , <color-stop-list>",
		"radial-shape": "circle|ellipse",
		"radial-size": "<radial-extent>|<length [0,∞]>|<length-percentage [0,∞]>{2}",
		ratio: "<number [0,∞]> [/ <number [0,∞]>]?",
		"ray()": "ray( <angle>&&<ray-size>?&&contain?&&[at <position>]? )",
		"ray-size": "closest-side|closest-corner|farthest-side|farthest-corner|sides",
		"rect()": "rect( [<length-percentage>|auto]{4} [round <'border-radius'>]? )",
		"rectangular-color-space": "srgb|srgb-linear|display-p3|display-p3-linear|a98-rgb|prophoto-rgb|rec2020|lab|oklab|xyz|xyz-d50|xyz-d65",
		"relative-selector": "<combinator>? <complex-selector>",
		"relative-selector-list": "<relative-selector>#",
		"relative-size": "larger|smaller",
		"rem()": "rem( <calc-sum> , <calc-sum> )",
		"repeat-style": "repeat-x|repeat-y|[repeat|space|round|no-repeat]{1,2}",
		"repeating-conic-gradient()": "repeating-conic-gradient( [<conic-gradient-syntax>] )",
		"repeating-linear-gradient()": "repeating-linear-gradient( [<linear-gradient-syntax>] )",
		"repeating-radial-gradient()": "repeating-radial-gradient( [<radial-gradient-syntax>] )",
		"reversed-counter-name": "reversed( <counter-name> )",
		"rgb()": "rgb( <percentage>#{3} , <alpha-value>? )|rgb( <number>#{3} , <alpha-value>? )|rgb( [<number>|<percentage>|none]{3} [/ [<alpha-value>|none]]? )",
		"rgba()": "rgba( <percentage>#{3} , <alpha-value>? )|rgba( <number>#{3} , <alpha-value>? )|rgba( [<number>|<percentage>|none]{3} [/ [<alpha-value>|none]]? )",
		"rotate()": "rotate( [<angle>|<zero>] )",
		"rotate3d()": "rotate3d( <number> , <number> , <number> , [<angle>|<zero>] )",
		"rotateX()": "rotateX( [<angle>|<zero>] )",
		"rotateY()": "rotateY( [<angle>|<zero>] )",
		"rotateZ()": "rotateZ( [<angle>|<zero>] )",
		"round()": "round( <rounding-strategy>? , <calc-sum> , <calc-sum> )",
		"rounding-strategy": "nearest|up|down|to-zero",
		"saturate()": "saturate( [<number>|<percentage>]? )",
		"scale()": "scale( [<number>|<percentage>]#{1,2} )",
		"scale3d()": "scale3d( [<number>|<percentage>]#{3} )",
		"scaleX()": "scaleX( [<number>|<percentage>] )",
		"scaleY()": "scaleY( [<number>|<percentage>] )",
		"scaleZ()": "scaleZ( [<number>|<percentage>] )",
		"scope-end": "<forgiving-selector-list>",
		"scope-start": "<forgiving-selector-list>",
		"scroll()": "scroll( [<scroller>||<axis>]? )",
		scroller: "root|nearest|self",
		"scroll-state-feature": "<media-query-list>",
		"scroll-state-in-parens": "( <scroll-state-query> )|( <scroll-state-feature> )|<general-enclosed>",
		"scroll-state-query": "not <scroll-state-in-parens>|<scroll-state-in-parens> [[and <scroll-state-in-parens>]*|[or <scroll-state-in-parens>]*]|<scroll-state-feature>",
		"selector-list": "<complex-selector-list>",
		"self-position": "center|start|end|self-start|self-end|flex-start|flex-end",
		"sepia()": "sepia( [<number>|<percentage>]? )",
		shadow: "inset?&&<length>{2,4}&&<color>?",
		"shadow-t": "[<length>{2,3}&&<color>?]",
		shape: "rect( <top> , <right> , <bottom> , <left> )|rect( <top> <right> <bottom> <left> )",
		"shape-box": "<visual-box>|margin-box",
		"side-or-corner": "[left|right]||[top|bottom]",
		"sign()": "sign( <calc-sum> )",
		"signed-integer": "<number-token>",
		"signless-integer": "<number-token>",
		"sin()": "sin( <calc-sum> )",
		"single-animation": "<'animation-duration'>||<easing-function>||<'animation-delay'>||<single-animation-iteration-count>||<single-animation-direction>||<single-animation-fill-mode>||<single-animation-play-state>||[none|<keyframes-name>]||<single-animation-timeline>",
		"single-animation-composition": "replace|add|accumulate",
		"single-animation-direction": "normal|reverse|alternate|alternate-reverse",
		"single-animation-fill-mode": "none|forwards|backwards|both",
		"single-animation-iteration-count": "infinite|<number>",
		"single-animation-play-state": "running|paused",
		"single-animation-timeline": "auto|none|<dashed-ident>|<scroll()>|<view()>",
		"single-transition": "[none|<single-transition-property>]||<time>||<easing-function>||<time>||<transition-behavior-value>",
		"single-transition-property": "all|<custom-ident>",
		size: "closest-side|farthest-side|closest-corner|farthest-corner|<length>|<length-percentage>{2}",
		"size-feature": "<mf-plain>|<mf-boolean>|<mf-range>",
		"skew()": "skew( [<angle>|<zero>] , [<angle>|<zero>]? )",
		"skewX()": "skewX( [<angle>|<zero>] )",
		"skewY()": "skewY( [<angle>|<zero>] )",
		"sqrt()": "sqrt( <calc-sum> )",
		"step-position": "jump-start|jump-end|jump-none|jump-both|start|end",
		"step-easing-function": "step-start|step-end|<steps()>",
		"steps()": "steps( <integer> , <step-position>? )",
		"style-feature": "<declaration>",
		"style-in-parens": "( <style-condition> )|( <style-feature> )|<general-enclosed>",
		"style-query": "<style-condition>|<style-feature>",
		"subclass-selector": "<id-selector>|<class-selector>|<attribute-selector>|<pseudo-class-selector>",
		"superellipse()": "superellipse( [<number>|infinity|-infinity] )",
		"supports-condition": "not <supports-in-parens>|<supports-in-parens> [and <supports-in-parens>]*|<supports-in-parens> [or <supports-in-parens>]*",
		"supports-decl": "( <declaration> )",
		"supports-feature": "<supports-decl>|<supports-selector-fn>",
		"supports-in-parens": "( <supports-condition> )|<supports-feature>|<general-enclosed>",
		"supports-selector-fn": "selector( <complex-selector> )",
		symbol: "<string>|<image>|<custom-ident>",
		"symbols()": "symbols( <symbols-type>? [<string>|<image>]+ )",
		"symbols-type": "cyclic|numeric|alphabetic|symbolic|fixed",
		"system-color": "AccentColor|AccentColorText|ActiveText|ButtonBorder|ButtonFace|ButtonText|Canvas|CanvasText|Field|FieldText|GrayText|Highlight|HighlightText|LinkText|Mark|MarkText|SelectedItem|SelectedItemText|VisitedText",
		"system-family-name": "caption|icon|menu|message-box|small-caption|status-bar",
		"tan()": "tan( <calc-sum> )",
		target: "<target-counter()>|<target-counters()>|<target-text()>",
		"target-counter()": "target-counter( [<string>|<url>] , <custom-ident> , <counter-style>? )",
		"target-counters()": "target-counters( [<string>|<url>] , <custom-ident> , <string> , <counter-style>? )",
		"target-text()": "target-text( [<string>|<url>] , [content|before|after|first-letter]? )",
		"text-edge": "[text|cap|ex|ideographic|ideographic-ink] [text|alphabetic|ideographic|ideographic-ink]?",
		"time-percentage": "<time>|<percentage>",
		"timeline-range-name": "cover|contain|entry|exit|entry-crossing|exit-crossing",
		"track-breadth": "<length-percentage>|<flex>|min-content|max-content|auto",
		"track-list": "[<line-names>? [<track-size>|<track-repeat>]]+ <line-names>?",
		"track-repeat": "repeat( [<integer [1,∞]>] , [<line-names>? <track-size>]+ <line-names>? )",
		"track-size": "<track-breadth>|minmax( <inflexible-breadth> , <track-breadth> )|fit-content( <length-percentage> )",
		"transform-function": "<matrix()>|<translate()>|<translateX()>|<translateY()>|<scale()>|<scaleX()>|<scaleY()>|<rotate()>|<skew()>|<skewX()>|<skewY()>|<matrix3d()>|<translate3d()>|<translateZ()>|<scale3d()>|<scaleZ()>|<rotate3d()>|<rotateX()>|<rotateY()>|<rotateZ()>|<perspective()>",
		"transform-list": "<transform-function>+",
		"transition-behavior-value": "normal|allow-discrete",
		"translate()": "translate( <length-percentage> , <length-percentage>? )",
		"translate3d()": "translate3d( <length-percentage> , <length-percentage> , <length> )",
		"translateX()": "translateX( <length-percentage> )",
		"translateY()": "translateY( <length-percentage> )",
		"translateZ()": "translateZ( <length> )",
		"try-size": "most-width|most-height|most-block-size|most-inline-size",
		"try-tactic": "flip-block||flip-inline||flip-start",
		"type-or-unit": "string|color|url|integer|number|length|angle|time|frequency|cap|ch|em|ex|ic|lh|rlh|rem|vb|vi|vw|vh|vmin|vmax|mm|Q|cm|in|pt|pc|px|deg|grad|rad|turn|ms|s|Hz|kHz|%",
		"type-selector": "<wq-name>|<ns-prefix>? '*'",
		"var()": "var( <custom-property-name> , <declaration-value>? )",
		"view()": "view( [<axis>||<'view-timeline-inset'>]? )",
		"viewport-length": "auto|<length-percentage>",
		"visual-box": "content-box|padding-box|border-box",
		"wq-name": "<ns-prefix>? <ident-token>",
		"xywh()": "xywh( <length-percentage>{2} <length-percentage [0,∞]>{2} [round <'border-radius'>]? )",
		xyz: "xyz|xyz-d50|xyz-d65",
		"xyz-params": "<xyz-space> [<number>|<percentage>|none]{3}",
		"-legacy-gradient": "<-webkit-gradient()>|<-legacy-linear-gradient>|<-legacy-repeating-linear-gradient>|<-legacy-radial-gradient>|<-legacy-repeating-radial-gradient>",
		"-legacy-linear-gradient": "-moz-linear-gradient( <-legacy-linear-gradient-arguments> )|-webkit-linear-gradient( <-legacy-linear-gradient-arguments> )|-o-linear-gradient( <-legacy-linear-gradient-arguments> )",
		"-legacy-repeating-linear-gradient": "-moz-repeating-linear-gradient( <-legacy-linear-gradient-arguments> )|-webkit-repeating-linear-gradient( <-legacy-linear-gradient-arguments> )|-o-repeating-linear-gradient( <-legacy-linear-gradient-arguments> )",
		"-legacy-linear-gradient-arguments": "[<angle>|<side-or-corner>]? , <color-stop-list>",
		"-legacy-radial-gradient": "-moz-radial-gradient( <-legacy-radial-gradient-arguments> )|-webkit-radial-gradient( <-legacy-radial-gradient-arguments> )|-o-radial-gradient( <-legacy-radial-gradient-arguments> )",
		"-legacy-repeating-radial-gradient": "-moz-repeating-radial-gradient( <-legacy-radial-gradient-arguments> )|-webkit-repeating-radial-gradient( <-legacy-radial-gradient-arguments> )|-o-repeating-radial-gradient( <-legacy-radial-gradient-arguments> )",
		"-legacy-radial-gradient-arguments": "[<position> ,]? [[[<-legacy-radial-gradient-shape>||<-legacy-radial-gradient-size>]|[<length>|<percentage>]{2}] ,]? <color-stop-list>",
		"-legacy-radial-gradient-size": "closest-side|closest-corner|farthest-side|farthest-corner|contain|cover",
		"-legacy-radial-gradient-shape": "circle|ellipse",
		"-non-standard-font": "-apple-system-body|-apple-system-headline|-apple-system-subheadline|-apple-system-caption1|-apple-system-caption2|-apple-system-footnote|-apple-system-short-body|-apple-system-short-headline|-apple-system-short-subheadline|-apple-system-short-caption1|-apple-system-short-footnote|-apple-system-tall-body",
		"-non-standard-color": "-moz-ButtonDefault|-moz-ButtonHoverFace|-moz-ButtonHoverText|-moz-CellHighlight|-moz-CellHighlightText|-moz-Combobox|-moz-ComboboxText|-moz-Dialog|-moz-DialogText|-moz-dragtargetzone|-moz-EvenTreeRow|-moz-Field|-moz-FieldText|-moz-html-CellHighlight|-moz-html-CellHighlightText|-moz-mac-accentdarkestshadow|-moz-mac-accentdarkshadow|-moz-mac-accentface|-moz-mac-accentlightesthighlight|-moz-mac-accentlightshadow|-moz-mac-accentregularhighlight|-moz-mac-accentregularshadow|-moz-mac-chrome-active|-moz-mac-chrome-inactive|-moz-mac-focusring|-moz-mac-menuselect|-moz-mac-menushadow|-moz-mac-menutextselect|-moz-MenuHover|-moz-MenuHoverText|-moz-MenuBarText|-moz-MenuBarHoverText|-moz-nativehyperlinktext|-moz-OddTreeRow|-moz-win-communicationstext|-moz-win-mediatext|-moz-activehyperlinktext|-moz-default-background-color|-moz-default-color|-moz-hyperlinktext|-moz-visitedhyperlinktext|-webkit-activelink|-webkit-focus-ring-color|-webkit-link|-webkit-text",
		"-non-standard-image-rendering": "optimize-contrast|-moz-crisp-edges|-o-crisp-edges|-webkit-optimize-contrast",
		"-non-standard-overflow": "overlay|-moz-scrollbars-none|-moz-scrollbars-horizontal|-moz-scrollbars-vertical|-moz-hidden-unscrollable",
		"-non-standard-size": "intrinsic|min-intrinsic|-webkit-fill-available|-webkit-fit-content|-webkit-min-content|-webkit-max-content|-moz-available|-moz-fit-content|-moz-min-content|-moz-max-content",
		"-webkit-gradient()": "-webkit-gradient( <-webkit-gradient-type> , <-webkit-gradient-point> [, <-webkit-gradient-point>|, <-webkit-gradient-radius> , <-webkit-gradient-point>] [, <-webkit-gradient-radius>]? [, <-webkit-gradient-color-stop>]* )",
		"-webkit-gradient-color-stop": "from( <color> )|color-stop( [<number-zero-one>|<percentage>] , <color> )|to( <color> )",
		"-webkit-gradient-point": "[left|center|right|<length-percentage>] [top|center|bottom|<length-percentage>]",
		"-webkit-gradient-radius": "<length>|<percentage>",
		"-webkit-gradient-type": "linear|radial",
		"-webkit-mask-box-repeat": "repeat|stretch|round",
		"-ms-filter-function-list": "<-ms-filter-function>+",
		"-ms-filter-function": "<-ms-filter-function-progid>|<-ms-filter-function-legacy>",
		"-ms-filter-function-progid": "'progid:' [<ident-token> '.']* [<ident-token>|<function-token> <any-value>? )]",
		"-ms-filter-function-legacy": "<ident-token>|<function-token> <any-value>? )",
		age: "child|young|old",
		"attr-name": "<wq-name>",
		"attr-fallback": "<any-value>",
		autospace: "no-autospace|[ideograph-alpha||ideograph-numeric||punctuation]||[insert|replace]",
		bottom: "<length>|auto",
		"generic-voice": "[<age>? <gender> <integer>?]",
		gender: "male|female|neutral",
		"generic-script-specific": "generic( kai )|generic( fangsong )|generic( nastaliq )",
		"-non-standard-generic-family": "-apple-system|BlinkMacSystemFont",
		"intrinsic-size-keyword": "min-content|max-content|fit-content",
		left: "<length>|auto",
		"device-cmyk()": "<legacy-device-cmyk-syntax>|<modern-device-cmyk-syntax>",
		"legacy-device-cmyk-syntax": "device-cmyk( <number>#{4} )",
		"modern-device-cmyk-syntax": "device-cmyk( <cmyk-component>{4} [/ [<alpha-value>|none]]? )",
		"cmyk-component": "<number>|<percentage>|none",
		"color-space": "<rectangular-color-space>|<polar-color-space>|<custom-color-space>",
		right: "<length>|auto",
		"forgiving-selector-list": "<complex-real-selector-list>",
		"forgiving-relative-selector-list": "<relative-real-selector-list>",
		"complex-real-selector-list": "<complex-real-selector>#",
		"simple-selector-list": "<simple-selector>#",
		"relative-real-selector-list": "<relative-real-selector>#",
		"complex-selector-unit": "[<compound-selector>? <pseudo-compound-selector>*]!",
		"complex-real-selector": "<compound-selector> [<combinator>? <compound-selector>]*",
		"relative-real-selector": "<combinator>? <complex-real-selector>",
		"pseudo-compound-selector": "<pseudo-element-selector> <pseudo-class-selector>*",
		"simple-selector": "<type-selector>|<subclass-selector>",
		"legacy-pseudo-element-selector": "':' [before|after|first-line|first-letter]",
		"svg-length": "<percentage>|<length>|<number>",
		"svg-writing-mode": "lr-tb|rl-tb|tb-rl|lr|rl|tb",
		top: "<length>|auto",
		x: "<number>",
		y: "<number>",
		declaration: "<ident-token> : <declaration-value>? ['!' important]?",
		"declaration-list": "[<declaration>? ';']* <declaration>?",
		url: "url( <string> <url-modifier>* )|<url-token>",
		"url-modifier": "<ident>|<function-token> <any-value> )",
		"number-zero-one": "<number [0,1]>",
		"number-one-or-greater": "<number [1,∞]>",
		"xyz-space": "xyz|xyz-d50|xyz-d65",
		"style-condition": "not <style-in-parens>|<style-in-parens> [[and <style-in-parens>]*|[or <style-in-parens>]*]",
		"-non-standard-display": "-ms-inline-flexbox|-ms-grid|-ms-inline-grid|-webkit-flex|-webkit-inline-flex|-webkit-box|-webkit-inline-box|-moz-inline-stack|-moz-box|-moz-inline-box",
		"inset-area": "[[left|center|right|span-left|span-right|x-start|x-end|span-x-start|span-x-end|x-self-start|x-self-end|span-x-self-start|span-x-self-end|span-all]||[top|center|bottom|span-top|span-bottom|y-start|y-end|span-y-start|span-y-end|y-self-start|y-self-end|span-y-self-start|span-y-self-end|span-all]|[block-start|center|block-end|span-block-start|span-block-end|span-all]||[inline-start|center|inline-end|span-inline-start|span-inline-end|span-all]|[self-block-start|self-block-end|span-self-block-start|span-self-block-end|span-all]||[self-inline-start|self-inline-end|span-self-inline-start|span-self-inline-end|span-all]|[start|center|end|span-start|span-end|span-all]{1,2}|[self-start|center|self-end|span-self-start|span-self-end|span-all]{1,2}]",
		syntax: "'*'|<syntax-component> [<syntax-combinator> <syntax-component>]*|<syntax-string>",
		"syntax-component": "<syntax-single-component> <syntax-multiplier>?|'<' transform-list '>'",
		"syntax-single-component": "'<' <syntax-type-name> '>'|<ident>",
		"syntax-type-name": "angle|color|custom-ident|image|integer|length|length-percentage|number|percentage|resolution|string|time|url|transform-function",
		"syntax-combinator": "'|'",
		"syntax-multiplier": "'#'|'+'",
		"syntax-string": "<string>"
	},
	properties: {
		"--*": "<declaration-value>",
		"-ms-accelerator": "false|true",
		"-ms-block-progression": "tb|rl|bt|lr",
		"-ms-content-zoom-chaining": "none|chained",
		"-ms-content-zoom-limit": "<'-ms-content-zoom-limit-min'> <'-ms-content-zoom-limit-max'>",
		"-ms-content-zoom-limit-max": "<percentage>",
		"-ms-content-zoom-limit-min": "<percentage>",
		"-ms-content-zoom-snap": "<'-ms-content-zoom-snap-type'>||<'-ms-content-zoom-snap-points'>",
		"-ms-content-zoom-snap-points": "snapInterval( <percentage> , <percentage> )|snapList( <percentage># )",
		"-ms-content-zoom-snap-type": "none|proximity|mandatory",
		"-ms-content-zooming": "none|zoom",
		"-ms-filter": "<string>",
		"-ms-flow-from": "[none|<custom-ident>]#",
		"-ms-flow-into": "[none|<custom-ident>]#",
		"-ms-grid-columns": "none|<track-list>|<auto-track-list>",
		"-ms-grid-rows": "none|<track-list>|<auto-track-list>",
		"-ms-high-contrast-adjust": "auto|none",
		"-ms-hyphenate-limit-chars": "auto|<integer>{1,3}",
		"-ms-hyphenate-limit-lines": "no-limit|<integer>",
		"-ms-hyphenate-limit-zone": "<percentage>|<length>",
		"-ms-ime-align": "auto|after",
		"-ms-overflow-style": "auto|none|scrollbar|-ms-autohiding-scrollbar",
		"-ms-scroll-chaining": "chained|none",
		"-ms-scroll-limit": "<'-ms-scroll-limit-x-min'> <'-ms-scroll-limit-y-min'> <'-ms-scroll-limit-x-max'> <'-ms-scroll-limit-y-max'>",
		"-ms-scroll-limit-x-max": "auto|<length>",
		"-ms-scroll-limit-x-min": "<length>",
		"-ms-scroll-limit-y-max": "auto|<length>",
		"-ms-scroll-limit-y-min": "<length>",
		"-ms-scroll-rails": "none|railed",
		"-ms-scroll-snap-points-x": "snapInterval( <length-percentage> , <length-percentage> )|snapList( <length-percentage># )",
		"-ms-scroll-snap-points-y": "snapInterval( <length-percentage> , <length-percentage> )|snapList( <length-percentage># )",
		"-ms-scroll-snap-type": "none|proximity|mandatory",
		"-ms-scroll-snap-x": "<'-ms-scroll-snap-type'> <'-ms-scroll-snap-points-x'>",
		"-ms-scroll-snap-y": "<'-ms-scroll-snap-type'> <'-ms-scroll-snap-points-y'>",
		"-ms-scroll-translation": "none|vertical-to-horizontal",
		"-ms-scrollbar-3dlight-color": "<color>",
		"-ms-scrollbar-arrow-color": "<color>",
		"-ms-scrollbar-base-color": "<color>",
		"-ms-scrollbar-darkshadow-color": "<color>",
		"-ms-scrollbar-face-color": "<color>",
		"-ms-scrollbar-highlight-color": "<color>",
		"-ms-scrollbar-shadow-color": "<color>",
		"-ms-scrollbar-track-color": "<color>",
		"-ms-text-autospace": "none|ideograph-alpha|ideograph-numeric|ideograph-parenthesis|ideograph-space",
		"-ms-touch-select": "grippers|none",
		"-ms-user-select": "none|element|text",
		"-ms-wrap-flow": "auto|both|start|end|maximum|clear",
		"-ms-wrap-margin": "<length>",
		"-ms-wrap-through": "wrap|none",
		"-moz-appearance": "none|button|button-arrow-down|button-arrow-next|button-arrow-previous|button-arrow-up|button-bevel|button-focus|caret|checkbox|checkbox-container|checkbox-label|checkmenuitem|dualbutton|groupbox|listbox|listitem|menuarrow|menubar|menucheckbox|menuimage|menuitem|menuitemtext|menulist|menulist-button|menulist-text|menulist-textfield|menupopup|menuradio|menuseparator|meterbar|meterchunk|progressbar|progressbar-vertical|progresschunk|progresschunk-vertical|radio|radio-container|radio-label|radiomenuitem|range|range-thumb|resizer|resizerpanel|scale-horizontal|scalethumbend|scalethumb-horizontal|scalethumbstart|scalethumbtick|scalethumb-vertical|scale-vertical|scrollbarbutton-down|scrollbarbutton-left|scrollbarbutton-right|scrollbarbutton-up|scrollbarthumb-horizontal|scrollbarthumb-vertical|scrollbartrack-horizontal|scrollbartrack-vertical|searchfield|separator|sheet|spinner|spinner-downbutton|spinner-textfield|spinner-upbutton|splitter|statusbar|statusbarpanel|tab|tabpanel|tabpanels|tab-scroll-arrow-back|tab-scroll-arrow-forward|textfield|textfield-multiline|toolbar|toolbarbutton|toolbarbutton-dropdown|toolbargripper|toolbox|tooltip|treeheader|treeheadercell|treeheadersortarrow|treeitem|treeline|treetwisty|treetwistyopen|treeview|-moz-mac-unified-toolbar|-moz-win-borderless-glass|-moz-win-browsertabbar-toolbox|-moz-win-communicationstext|-moz-win-communications-toolbox|-moz-win-exclude-glass|-moz-win-glass|-moz-win-mediatext|-moz-win-media-toolbox|-moz-window-button-box|-moz-window-button-box-maximized|-moz-window-button-close|-moz-window-button-maximize|-moz-window-button-minimize|-moz-window-button-restore|-moz-window-frame-bottom|-moz-window-frame-left|-moz-window-frame-right|-moz-window-titlebar|-moz-window-titlebar-maximized",
		"-moz-binding": "<url>|none",
		"-moz-border-bottom-colors": "<color>+|none",
		"-moz-border-left-colors": "<color>+|none",
		"-moz-border-right-colors": "<color>+|none",
		"-moz-border-top-colors": "<color>+|none",
		"-moz-context-properties": "none|[fill|fill-opacity|stroke|stroke-opacity]#",
		"-moz-float-edge": "border-box|content-box|margin-box|padding-box",
		"-moz-force-broken-image-icon": "0|1",
		"-moz-orient": "inline|block|horizontal|vertical",
		"-moz-outline-radius": "<outline-radius>{1,4} [/ <outline-radius>{1,4}]?",
		"-moz-outline-radius-bottomleft": "<outline-radius>",
		"-moz-outline-radius-bottomright": "<outline-radius>",
		"-moz-outline-radius-topleft": "<outline-radius>",
		"-moz-outline-radius-topright": "<outline-radius>",
		"-moz-stack-sizing": "ignore|stretch-to-fit",
		"-moz-text-blink": "none|blink",
		"-moz-user-focus": "ignore|normal|select-after|select-before|select-menu|select-same|select-all|none",
		"-moz-user-input": "auto|none|enabled|disabled",
		"-moz-user-modify": "read-only|read-write|write-only",
		"-moz-window-dragging": "drag|no-drag",
		"-moz-window-shadow": "default|menu|tooltip|sheet|none",
		"-webkit-appearance": "none|button|button-bevel|caps-lock-indicator|caret|checkbox|default-button|inner-spin-button|listbox|listitem|media-controls-background|media-controls-fullscreen-background|media-current-time-display|media-enter-fullscreen-button|media-exit-fullscreen-button|media-fullscreen-button|media-mute-button|media-overlay-play-button|media-play-button|media-seek-back-button|media-seek-forward-button|media-slider|media-sliderthumb|media-time-remaining-display|media-toggle-closed-captions-button|media-volume-slider|media-volume-slider-container|media-volume-sliderthumb|menulist|menulist-button|menulist-text|menulist-textfield|meter|progress-bar|progress-bar-value|push-button|radio|scrollbarbutton-down|scrollbarbutton-left|scrollbarbutton-right|scrollbarbutton-up|scrollbargripper-horizontal|scrollbargripper-vertical|scrollbarthumb-horizontal|scrollbarthumb-vertical|scrollbartrack-horizontal|scrollbartrack-vertical|searchfield|searchfield-cancel-button|searchfield-decoration|searchfield-results-button|searchfield-results-decoration|slider-horizontal|slider-vertical|sliderthumb-horizontal|sliderthumb-vertical|square-button|textarea|textfield|-apple-pay-button",
		"-webkit-border-before": "<'border-width'>||<'border-style'>||<color>",
		"-webkit-border-before-color": "<color>",
		"-webkit-border-before-style": "<'border-style'>",
		"-webkit-border-before-width": "<'border-width'>",
		"-webkit-box-reflect": "[above|below|right|left]? <length>? <image>?",
		"-webkit-line-clamp": "none|<integer>",
		"-webkit-mask": "[<mask-reference>||<position> [/ <bg-size>]?||<repeat-style>||[<visual-box>|border|padding|content|text]||[<visual-box>|border|padding|content]]#",
		"-webkit-mask-attachment": "<attachment>#",
		"-webkit-mask-clip": "[<coord-box>|no-clip|border|padding|content|text]#",
		"-webkit-mask-composite": "<composite-style>#",
		"-webkit-mask-image": "<mask-reference>#",
		"-webkit-mask-origin": "[<coord-box>|border|padding|content]#",
		"-webkit-mask-position": "<position>#",
		"-webkit-mask-position-x": "[<length-percentage>|left|center|right]#",
		"-webkit-mask-position-y": "[<length-percentage>|top|center|bottom]#",
		"-webkit-mask-repeat": "<repeat-style>#",
		"-webkit-mask-repeat-x": "repeat|no-repeat|space|round",
		"-webkit-mask-repeat-y": "repeat|no-repeat|space|round",
		"-webkit-mask-size": "<bg-size>#",
		"-webkit-overflow-scrolling": "auto|touch",
		"-webkit-tap-highlight-color": "<color>",
		"-webkit-text-fill-color": "<color>",
		"-webkit-text-stroke": "<length>||<color>",
		"-webkit-text-stroke-color": "<color>",
		"-webkit-text-stroke-width": "<length>",
		"-webkit-touch-callout": "default|none",
		"-webkit-user-modify": "read-only|read-write|read-write-plaintext-only",
		"-webkit-user-select": "auto|none|text|all",
		"accent-color": "auto|<color>",
		"align-content": "normal|<baseline-position>|<content-distribution>|<overflow-position>? <content-position>",
		"align-items": "normal|stretch|<baseline-position>|[<overflow-position>? <self-position>]|anchor-center",
		"align-self": "auto|normal|stretch|<baseline-position>|<overflow-position>? <self-position>|anchor-center",
		"align-tracks": "[normal|<baseline-position>|<content-distribution>|<overflow-position>? <content-position>]#",
		"alignment-baseline": "auto|baseline|before-edge|text-before-edge|middle|central|after-edge|text-after-edge|ideographic|alphabetic|hanging|mathematical",
		all: "initial|inherit|unset|revert|revert-layer",
		"anchor-name": "none|<dashed-ident>#",
		"anchor-scope": "none|all|<dashed-ident>#",
		animation: "<single-animation>#",
		"animation-composition": "<single-animation-composition>#",
		"animation-delay": "<time>#",
		"animation-direction": "<single-animation-direction>#",
		"animation-duration": "[auto|<time [0s,∞]>]#",
		"animation-fill-mode": "<single-animation-fill-mode>#",
		"animation-iteration-count": "<single-animation-iteration-count>#",
		"animation-name": "[none|<keyframes-name>]#",
		"animation-play-state": "<single-animation-play-state>#",
		"animation-range": "[<'animation-range-start'> <'animation-range-end'>?]#",
		"animation-range-end": "[normal|<length-percentage>|<timeline-range-name> <length-percentage>?]#",
		"animation-range-start": "[normal|<length-percentage>|<timeline-range-name> <length-percentage>?]#",
		"animation-timeline": "<single-animation-timeline>#",
		"animation-timing-function": "<easing-function>#",
		"animation-trigger": "[none|[<dashed-ident> <animation-action>+]+]#",
		appearance: "none|auto|<compat-auto>|<compat-special>",
		"aspect-ratio": "auto||<ratio>",
		"backdrop-filter": "none|<filter-value-list>",
		"backface-visibility": "visible|hidden",
		background: "<bg-layer>#? , <final-bg-layer>",
		"background-attachment": "<attachment>#",
		"background-blend-mode": "<blend-mode>#",
		"background-clip": "<bg-clip>#",
		"background-color": "<color>",
		"background-image": "<bg-image>#",
		"background-origin": "<visual-box>#",
		"background-position": "<bg-position>#",
		"background-position-x": "[center|[[left|right|x-start|x-end]? <length-percentage>?]!]#",
		"background-position-y": "[center|[[top|bottom|y-start|y-end]? <length-percentage>?]!]#",
		"background-repeat": "<repeat-style>#",
		"background-size": "<bg-size>#",
		"baseline-shift": "baseline|sub|super|<svg-length>",
		"baseline-source": "auto|first|last",
		"block-size": "<'width'>",
		border: "<line-width>||<line-style>||<color>",
		"border-block": "<'border-block-start'>",
		"border-block-color": "<'border-top-color'>{1,2}",
		"border-block-end": "<'border-top-width'>||<'border-top-style'>||<color>",
		"border-block-end-color": "<'border-top-color'>",
		"border-block-end-style": "<'border-top-style'>",
		"border-block-end-width": "<'border-top-width'>",
		"border-block-start": "<'border-top-width'>||<'border-top-style'>||<color>",
		"border-block-start-color": "<'border-top-color'>",
		"border-block-start-style": "<'border-top-style'>",
		"border-block-start-width": "<'border-top-width'>",
		"border-block-style": "<'border-top-style'>{1,2}",
		"border-block-width": "<'border-top-width'>{1,2}",
		"border-bottom": "<line-width>||<line-style>||<color>",
		"border-bottom-color": "<'border-top-color'>",
		"border-bottom-left-radius": "<length-percentage [0,∞]>{1,2}",
		"border-bottom-right-radius": "<length-percentage [0,∞]>{1,2}",
		"border-bottom-style": "<line-style>",
		"border-bottom-width": "<line-width>",
		"border-collapse": "separate|collapse",
		"border-color": "<color>{1,4}",
		"border-end-end-radius": "<'border-top-left-radius'>",
		"border-end-start-radius": "<'border-top-left-radius'>",
		"border-image": "<'border-image-source'>||<'border-image-slice'> [/ <'border-image-width'>|/ <'border-image-width'>? / <'border-image-outset'>]?||<'border-image-repeat'>",
		"border-image-outset": "[<length [0,∞]>|<number [0,∞]>]{1,4}",
		"border-image-repeat": "[stretch|repeat|round|space]{1,2}",
		"border-image-slice": "[<number [0,∞]>|<percentage [0,∞]>]{1,4}&&fill?",
		"border-image-source": "none|<image>",
		"border-image-width": "[<length-percentage [0,∞]>|<number [0,∞]>|auto]{1,4}",
		"border-inline": "<'border-block-start'>",
		"border-inline-color": "<'border-top-color'>{1,2}",
		"border-inline-end": "<'border-top-width'>||<'border-top-style'>||<color>",
		"border-inline-end-color": "<'border-top-color'>",
		"border-inline-end-style": "<'border-top-style'>",
		"border-inline-end-width": "<'border-top-width'>",
		"border-inline-start": "<'border-top-width'>||<'border-top-style'>||<color>",
		"border-inline-start-color": "<'border-top-color'>",
		"border-inline-start-style": "<'border-top-style'>",
		"border-inline-start-width": "<'border-top-width'>",
		"border-inline-style": "<'border-top-style'>{1,2}",
		"border-inline-width": "<'border-top-width'>{1,2}",
		"border-left": "<line-width>||<line-style>||<color>",
		"border-left-color": "<color>",
		"border-left-style": "<line-style>",
		"border-left-width": "<line-width>",
		"border-radius": "<length-percentage [0,∞]>{1,4} [/ <length-percentage [0,∞]>{1,4}]?",
		"border-right": "<line-width>||<line-style>||<color>",
		"border-right-color": "<color>",
		"border-right-style": "<line-style>",
		"border-right-width": "<line-width>",
		"border-spacing": "<length>{1,2}",
		"border-start-end-radius": "<'border-top-left-radius'>",
		"border-start-start-radius": "<'border-top-left-radius'>",
		"border-style": "<line-style>{1,4}",
		"border-top": "<line-width>||<line-style>||<color>",
		"border-top-color": "<color>",
		"border-top-left-radius": "<length-percentage [0,∞]>{1,2}",
		"border-top-right-radius": "<length-percentage [0,∞]>{1,2}",
		"border-top-style": "<line-style>",
		"border-top-width": "<line-width>",
		"border-width": "<line-width>{1,4}",
		bottom: "auto|<length-percentage>|<anchor()>|<anchor-size()>",
		"box-align": "start|center|end|baseline|stretch",
		"box-decoration-break": "slice|clone",
		"box-direction": "normal|reverse|inherit",
		"box-flex": "<number>",
		"box-flex-group": "<integer>",
		"box-lines": "single|multiple",
		"box-ordinal-group": "<integer>",
		"box-orient": "horizontal|vertical|inline-axis|block-axis|inherit",
		"box-pack": "start|center|end|justify",
		"box-shadow": "none|<shadow>#",
		"box-sizing": "content-box|border-box",
		"break-after": "auto|avoid|always|all|avoid-page|page|left|right|recto|verso|avoid-column|column|avoid-region|region",
		"break-before": "auto|avoid|always|all|avoid-page|page|left|right|recto|verso|avoid-column|column|avoid-region|region",
		"break-inside": "auto|avoid|avoid-page|avoid-column|avoid-region",
		"caption-side": "top|bottom",
		caret: "<'caret-color'>||<'caret-animation'>||<'caret-shape'>",
		"caret-animation": "auto|manual",
		"caret-color": "auto|<color>",
		"caret-shape": "auto|bar|block|underscore",
		clear: "none|left|right|both|inline-start|inline-end",
		clip: "<shape>|auto",
		"clip-path": "<clip-source>|[<basic-shape>||<geometry-box>]|none",
		"clip-rule": "nonzero|evenodd",
		color: "<color>",
		"color-interpolation-filters": "auto|sRGB|linearRGB",
		"color-scheme": "normal|[light|dark|<custom-ident>]+&&only?",
		"column-count": "<integer>|auto",
		"column-fill": "auto|balance",
		"column-gap": "normal|<length-percentage>",
		"column-height": "auto|<length [0,∞]>",
		"column-rule": "<'column-rule-width'>||<'column-rule-style'>||<'column-rule-color'>",
		"column-rule-color": "<color>",
		"column-rule-style": "<'border-style'>",
		"column-rule-width": "<'border-width'>",
		"column-span": "none|all",
		"column-width": "auto|<length [0,∞]>",
		"column-wrap": "auto|nowrap|wrap",
		columns: "[<'column-width'>||<'column-count'>] [/ <'column-height'>]?",
		contain: "none|strict|content|[[size||inline-size]||layout||style||paint]",
		"contain-intrinsic-block-size": "auto? [none|<length>]",
		"contain-intrinsic-height": "auto? [none|<length>]",
		"contain-intrinsic-inline-size": "auto? [none|<length>]",
		"contain-intrinsic-size": "[auto? [none|<length>]]{1,2}",
		"contain-intrinsic-width": "auto? [none|<length>]",
		container: "<'container-name'> [/ <'container-type'>]?",
		"container-name": "none|<custom-ident>+",
		"container-type": "normal||[size|inline-size]",
		content: "normal|none|[<content-replacement>|<content-list>] [/ [<string>|<counter>|<attr()>]+]?",
		"content-visibility": "visible|auto|hidden",
		"corner-block-end-shape": "<corner-shape-value>{1,2}",
		"corner-block-start-shape": "<corner-shape-value>{1,2}",
		"corner-bottom-shape": "<corner-shape-value>{1,2}",
		"corner-bottom-left-shape": "<corner-shape-value>",
		"corner-bottom-right-shape": "<corner-shape-value>",
		"corner-end-end-shape": "<corner-shape-value>",
		"corner-end-start-shape": "<corner-shape-value>",
		"corner-inline-end-shape": "<corner-shape-value>{1,2}",
		"corner-inline-start-shape": "<corner-shape-value>{1,2}",
		"corner-left-shape": "<corner-shape-value>{1,2}",
		"corner-right-shape": "<corner-shape-value>{1,2}",
		"corner-shape": "<corner-shape-value>{1,4}",
		"corner-start-start-shape": "<corner-shape-value>",
		"corner-start-end-shape": "<corner-shape-value>",
		"corner-top-shape": "<corner-shape-value>{1,2}",
		"corner-top-left-shape": "<corner-shape-value>",
		"corner-top-right-shape": "<corner-shape-value>",
		"counter-increment": "[<counter-name> <integer>?]+|none",
		"counter-reset": "[<counter-name> <integer>?|<reversed-counter-name> <integer>?]+|none",
		"counter-set": "[<counter-name> <integer>?]+|none",
		cursor: "[[<url> [<x> <y>]? ,]* [auto|default|none|context-menu|help|pointer|progress|wait|cell|crosshair|text|vertical-text|alias|copy|move|no-drop|not-allowed|e-resize|n-resize|ne-resize|nw-resize|s-resize|se-resize|sw-resize|w-resize|ew-resize|ns-resize|nesw-resize|nwse-resize|col-resize|row-resize|all-scroll|zoom-in|zoom-out|grab|grabbing|hand|-webkit-grab|-webkit-grabbing|-webkit-zoom-in|-webkit-zoom-out|-moz-grab|-moz-grabbing|-moz-zoom-in|-moz-zoom-out]]",
		cx: "<length>|<percentage>",
		cy: "<length>|<percentage>",
		d: "none|path( <string> )",
		direction: "ltr|rtl",
		display: "[<display-outside>||<display-inside>]|<display-listitem>|<display-internal>|<display-box>|<display-legacy>|<-non-standard-display>",
		"dominant-baseline": "auto|use-script|no-change|reset-size|ideographic|alphabetic|hanging|mathematical|central|middle|text-after-edge|text-before-edge",
		"dynamic-range-limit": "standard|no-limit|constrained|<dynamic-range-limit-mix()>",
		"empty-cells": "show|hide",
		"field-sizing": "content|fixed",
		fill: "<paint>",
		"fill-opacity": "<number-zero-one>|<percentage>",
		"fill-rule": "nonzero|evenodd",
		filter: "none|<filter-value-list>|<-ms-filter-function-list>",
		flex: "none|[<'flex-grow'> <'flex-shrink'>?||<'flex-basis'>]",
		"flex-basis": "content|<'width'>",
		"flex-direction": "row|row-reverse|column|column-reverse",
		"flex-flow": "<'flex-direction'>||<'flex-wrap'>",
		"flex-grow": "<number>",
		"flex-shrink": "<number>",
		"flex-wrap": "nowrap|wrap|wrap-reverse",
		float: "left|right|none|inline-start|inline-end",
		"flood-color": "<color>",
		"flood-opacity": "<'opacity'>",
		font: "[[<'font-style'>||<font-variant-css2>||<'font-weight'>||<font-width-css3>]? <'font-size'> [/ <'line-height'>]? <'font-family'>#]|<system-family-name>|<-non-standard-font>",
		"font-family": "[<family-name>|<generic-family>]#",
		"font-feature-settings": "normal|<feature-tag-value>#",
		"font-kerning": "auto|normal|none",
		"font-language-override": "normal|<string>",
		"font-optical-sizing": "auto|none",
		"font-palette": "normal|light|dark|<palette-identifier>|<palette-mix()>",
		"font-size": "<absolute-size>|<relative-size>|<length-percentage [0,∞]>|math",
		"font-size-adjust": "none|[ex-height|cap-height|ch-width|ic-width|ic-height]? [from-font|<number>]",
		"font-smooth": "auto|never|always|<absolute-size>|<length>",
		"font-stretch": "<font-stretch-absolute>",
		"font-style": "normal|italic|oblique <angle>?",
		"font-synthesis": "none|[weight||style||small-caps||position]",
		"font-synthesis-position": "auto|none",
		"font-synthesis-small-caps": "auto|none",
		"font-synthesis-style": "auto|none",
		"font-synthesis-weight": "auto|none",
		"font-variant": "normal|none|[<common-lig-values>||<discretionary-lig-values>||<historical-lig-values>||<contextual-alt-values>||stylistic( <feature-value-name> )||historical-forms||styleset( <feature-value-name># )||character-variant( <feature-value-name># )||swash( <feature-value-name> )||ornaments( <feature-value-name> )||annotation( <feature-value-name> )||[small-caps|all-small-caps|petite-caps|all-petite-caps|unicase|titling-caps]||<numeric-figure-values>||<numeric-spacing-values>||<numeric-fraction-values>||ordinal||slashed-zero||<east-asian-variant-values>||<east-asian-width-values>||ruby]",
		"font-variant-alternates": "normal|[stylistic( <feature-value-name> )||historical-forms||styleset( <feature-value-name># )||character-variant( <feature-value-name># )||swash( <feature-value-name> )||ornaments( <feature-value-name> )||annotation( <feature-value-name> )]",
		"font-variant-caps": "normal|small-caps|all-small-caps|petite-caps|all-petite-caps|unicase|titling-caps",
		"font-variant-east-asian": "normal|[<east-asian-variant-values>||<east-asian-width-values>||ruby]",
		"font-variant-emoji": "normal|text|emoji|unicode",
		"font-variant-ligatures": "normal|none|[<common-lig-values>||<discretionary-lig-values>||<historical-lig-values>||<contextual-alt-values>]",
		"font-variant-numeric": "normal|[<numeric-figure-values>||<numeric-spacing-values>||<numeric-fraction-values>||ordinal||slashed-zero]",
		"font-variant-position": "normal|sub|super",
		"font-variation-settings": "normal|[<string> <number>]#",
		"font-weight": "<font-weight-absolute>|bolder|lighter",
		"font-width": "normal|<percentage [0,∞]>|ultra-condensed|extra-condensed|condensed|semi-condensed|semi-expanded|expanded|extra-expanded|ultra-expanded",
		"forced-color-adjust": "auto|none|preserve-parent-color",
		gap: "<'row-gap'> <'column-gap'>?",
		grid: "<'grid-template'>|<'grid-template-rows'> / [auto-flow&&dense?] <'grid-auto-columns'>?|[auto-flow&&dense?] <'grid-auto-rows'>? / <'grid-template-columns'>",
		"grid-area": "<grid-line> [/ <grid-line>]{0,3}",
		"grid-auto-columns": "<track-size>+",
		"grid-auto-flow": "[row|column]||dense",
		"grid-auto-rows": "<track-size>+",
		"grid-column": "<grid-line> [/ <grid-line>]?",
		"grid-column-end": "<grid-line>",
		"grid-column-gap": "<length-percentage>",
		"grid-column-start": "<grid-line>",
		"grid-gap": "<'grid-row-gap'> <'grid-column-gap'>?",
		"grid-row": "<grid-line> [/ <grid-line>]?",
		"grid-row-end": "<grid-line>",
		"grid-row-gap": "<length-percentage>",
		"grid-row-start": "<grid-line>",
		"grid-template": "none|[<'grid-template-rows'> / <'grid-template-columns'>]|[<line-names>? <string> <track-size>? <line-names>?]+ [/ <explicit-track-list>]?",
		"grid-template-areas": "none|<string>+",
		"grid-template-columns": "none|<track-list>|<auto-track-list>|subgrid <line-name-list>?",
		"grid-template-rows": "none|<track-list>|<auto-track-list>|subgrid <line-name-list>?",
		"hanging-punctuation": "none|[first||[force-end|allow-end]||last]",
		height: "auto|<length-percentage [0,∞]>|min-content|max-content|fit-content|fit-content( <length-percentage [0,∞]> )|<calc-size()>|<anchor-size()>|stretch|<-non-standard-size>",
		"hyphenate-character": "auto|<string>",
		"hyphenate-limit-chars": "[auto|<integer>]{1,3}",
		hyphens: "none|manual|auto",
		"image-orientation": "from-image|<angle>|[<angle>? flip]",
		"image-rendering": "auto|crisp-edges|pixelated|smooth|optimizeSpeed|optimizeQuality|<-non-standard-image-rendering>",
		"image-resolution": "[from-image||<resolution>]&&snap?",
		"ime-mode": "auto|normal|active|inactive|disabled",
		"initial-letter": "normal|[<number> <integer>?]",
		"initial-letter-align": "[auto|alphabetic|hanging|ideographic]",
		"inline-size": "<'width'>",
		inset: "<'top'>{1,4}",
		"inset-block": "<'top'>{1,2}",
		"inset-block-end": "<'top'>",
		"inset-block-start": "<'top'>",
		"inset-inline": "<'top'>{1,2}",
		"inset-inline-end": "<'top'>",
		"inset-inline-start": "<'top'>",
		"interpolate-size": "numeric-only|allow-keywords",
		isolation: "auto|isolate",
		interactivity: "auto|inert",
		"interest-delay": "<'interest-delay-start'>{1,2}",
		"interest-delay-end": "normal|<time>",
		"interest-delay-start": "normal|<time>",
		"justify-content": "normal|<content-distribution>|<overflow-position>? [<content-position>|left|right]",
		"justify-items": "normal|stretch|<baseline-position>|<overflow-position>? [<self-position>|left|right]|legacy|legacy&&[left|right|center]|anchor-center",
		"justify-self": "auto|normal|stretch|<baseline-position>|<overflow-position>? [<self-position>|left|right]|anchor-center",
		"justify-tracks": "[normal|<content-distribution>|<overflow-position>? [<content-position>|left|right]]#",
		left: "auto|<length-percentage>|<anchor()>|<anchor-size()>",
		"letter-spacing": "normal|<length-percentage>",
		"lighting-color": "<color>",
		"line-break": "auto|loose|normal|strict|anywhere",
		"line-clamp": "none|<integer>",
		"line-height": "normal|<number>|<length>|<percentage>",
		"line-height-step": "<length>",
		"list-style": "<'list-style-type'>||<'list-style-position'>||<'list-style-image'>",
		"list-style-image": "<image>|none",
		"list-style-position": "inside|outside",
		"list-style-type": "<counter-style>|<string>|none",
		margin: "<'margin-top'>{1,4}",
		"margin-block": "<'margin-top'>{1,2}",
		"margin-block-end": "<'margin-top'>",
		"margin-block-start": "<'margin-top'>",
		"margin-bottom": "<length-percentage>|auto|<anchor-size()>",
		"margin-inline": "<'margin-top'>{1,2}",
		"margin-inline-end": "<'margin-top'>",
		"margin-inline-start": "<'margin-top'>",
		"margin-left": "<length-percentage>|auto|<anchor-size()>",
		"margin-right": "<length-percentage>|auto|<anchor-size()>",
		"margin-top": "<length-percentage>|auto|<anchor-size()>",
		"margin-trim": "none|in-flow|all",
		marker: "none|<url>",
		"marker-end": "none|<url>",
		"marker-mid": "none|<url>",
		"marker-start": "none|<url>",
		mask: "<mask-layer>#",
		"mask-border": "<'mask-border-source'>||<'mask-border-slice'> [/ <'mask-border-width'>? [/ <'mask-border-outset'>]?]?||<'mask-border-repeat'>||<'mask-border-mode'>",
		"mask-border-mode": "luminance|alpha",
		"mask-border-outset": "[<length>|<number>]{1,4}",
		"mask-border-repeat": "[stretch|repeat|round|space]{1,2}",
		"mask-border-slice": "<number-percentage>{1,4} fill?",
		"mask-border-source": "none|<image>",
		"mask-border-width": "[<length-percentage>|<number>|auto]{1,4}",
		"mask-clip": "[<coord-box>|no-clip]#",
		"mask-composite": "<compositing-operator>#",
		"mask-image": "<mask-reference>#",
		"mask-mode": "<masking-mode>#",
		"mask-origin": "<coord-box>#",
		"mask-position": "<position>#",
		"mask-repeat": "<repeat-style>#",
		"mask-size": "<bg-size>#",
		"mask-type": "luminance|alpha",
		"masonry-auto-flow": "[pack|next]||[definite-first|ordered]",
		"math-depth": "auto-add|add( <integer> )|<integer>",
		"math-shift": "normal|compact",
		"math-style": "normal|compact",
		"max-block-size": "<'max-width'>",
		"max-height": "none|<length-percentage [0,∞]>|min-content|max-content|fit-content|fit-content( <length-percentage [0,∞]> )|<calc-size()>|<anchor-size()>|stretch|<-non-standard-size>",
		"max-inline-size": "<'max-width'>",
		"max-lines": "none|<integer>",
		"max-width": "none|<length-percentage [0,∞]>|min-content|max-content|fit-content|fit-content( <length-percentage [0,∞]> )|<calc-size()>|<anchor-size()>|stretch|<-non-standard-size>",
		"min-block-size": "<'min-width'>",
		"min-height": "auto|<length-percentage [0,∞]>|min-content|max-content|fit-content|fit-content( <length-percentage [0,∞]> )|<calc-size()>|<anchor-size()>|stretch|<-non-standard-size>",
		"min-inline-size": "<'min-width'>",
		"min-width": "auto|<length-percentage [0,∞]>|min-content|max-content|fit-content|fit-content( <length-percentage [0,∞]> )|<calc-size()>|<anchor-size()>|stretch|<-non-standard-size>",
		"mix-blend-mode": "<blend-mode>|plus-darker|plus-lighter",
		"object-fit": "fill|contain|cover|none|scale-down",
		"object-position": "<position>",
		"object-view-box": "none|<basic-shape-rect>",
		offset: "[<'offset-position'>? [<'offset-path'> [<'offset-distance'>||<'offset-rotate'>]?]?]! [/ <'offset-anchor'>]?",
		"offset-anchor": "auto|<position>",
		"offset-distance": "<length-percentage>",
		"offset-path": "none|<offset-path>||<coord-box>",
		"offset-position": "normal|auto|<position>",
		"offset-rotate": "[auto|reverse]||<angle>",
		opacity: "<opacity-value>",
		order: "<integer>",
		orphans: "<integer>",
		outline: "<'outline-width'>||<'outline-style'>||<'outline-color'>",
		"outline-color": "auto|<color>",
		"outline-offset": "<length>",
		"outline-style": "auto|<outline-line-style>",
		"outline-width": "<line-width>",
		overflow: "[visible|hidden|clip|scroll|auto]{1,2}|<-non-standard-overflow>",
		"overflow-anchor": "auto|none",
		"overflow-block": "visible|hidden|clip|scroll|auto|<-non-standard-overflow>",
		"overflow-clip-box": "padding-box|content-box",
		"overflow-clip-margin": "<visual-box>||<length [0,∞]>",
		"overflow-inline": "visible|hidden|clip|scroll|auto|<-non-standard-overflow>",
		"overflow-wrap": "normal|break-word|anywhere",
		"overflow-x": "visible|hidden|clip|scroll|auto|<-non-standard-overflow>",
		"overflow-y": "visible|hidden|clip|scroll|auto|<-non-standard-overflow>",
		overlay: "none|auto",
		"overscroll-behavior": "[contain|none|auto]{1,2}",
		"overscroll-behavior-block": "contain|none|auto",
		"overscroll-behavior-inline": "contain|none|auto",
		"overscroll-behavior-x": "contain|none|auto",
		"overscroll-behavior-y": "contain|none|auto",
		padding: "<'padding-top'>{1,4}",
		"padding-block": "<'padding-top'>{1,2}",
		"padding-block-end": "<'padding-top'>",
		"padding-block-start": "<'padding-top'>",
		"padding-bottom": "<length-percentage [0,∞]>",
		"padding-inline": "<'padding-top'>{1,2}",
		"padding-inline-end": "<'padding-top'>",
		"padding-inline-start": "<'padding-top'>",
		"padding-left": "<length-percentage [0,∞]>",
		"padding-right": "<length-percentage [0,∞]>",
		"padding-top": "<length-percentage [0,∞]>",
		page: "auto|<custom-ident>",
		"page-break-after": "auto|always|avoid|left|right|recto|verso",
		"page-break-before": "auto|always|avoid|left|right|recto|verso",
		"page-break-inside": "auto|avoid",
		"paint-order": "normal|[fill||stroke||markers]",
		perspective: "none|<length>",
		"perspective-origin": "<position>",
		"place-content": "<'align-content'> <'justify-content'>?",
		"place-items": "<'align-items'> <'justify-items'>?",
		"place-self": "<'align-self'> <'justify-self'>?",
		"pointer-events": "auto|none|visiblePainted|visibleFill|visibleStroke|visible|painted|fill|stroke|all|inherit",
		position: "static|relative|absolute|sticky|fixed|-webkit-sticky",
		"position-anchor": "auto|none|<anchor-name>",
		"position-area": "none|<position-area>",
		"position-try": "<'position-try-order'>? <'position-try-fallbacks'>",
		"position-try-fallbacks": "none|[[<dashed-ident>||<try-tactic>]|<'position-area'>]#",
		"position-try-order": "normal|<try-size>",
		"position-visibility": "always|[anchors-valid||anchors-visible||no-overflow]",
		"print-color-adjust": "economy|exact",
		quotes: "none|auto|[<string> <string>]+",
		r: "<length>|<percentage>",
		"reading-flow": "normal|source-order|flex-visual|flex-flow|grid-rows|grid-columns|grid-order",
		"reading-order": "<integer>",
		resize: "none|both|horizontal|vertical|block|inline",
		right: "auto|<length-percentage>|<anchor()>|<anchor-size()>",
		rotate: "none|<angle>|[x|y|z|<number>{3}]&&<angle>",
		"row-gap": "normal|<length-percentage>",
		"ruby-align": "start|center|space-between|space-around",
		"ruby-merge": "separate|collapse|auto",
		"ruby-overhang": "auto|none",
		"ruby-position": "[alternate||[over|under]]|inter-character",
		rx: "<length>|<percentage>",
		ry: "<length>|<percentage>",
		scale: "none|[<number>|<percentage>]{1,3}",
		"scroll-behavior": "auto|smooth",
		"scroll-initial-target": "none|nearest",
		"scroll-margin": "<length>{1,4}",
		"scroll-margin-block": "<length>{1,2}",
		"scroll-margin-block-end": "<length>",
		"scroll-margin-block-start": "<length>",
		"scroll-margin-bottom": "<length>",
		"scroll-margin-inline": "<length>{1,2}",
		"scroll-margin-inline-end": "<length>",
		"scroll-margin-inline-start": "<length>",
		"scroll-margin-left": "<length>",
		"scroll-margin-right": "<length>",
		"scroll-margin-top": "<length>",
		"scroll-marker-group": "none|before|after",
		"scroll-padding": "[auto|<length-percentage>]{1,4}",
		"scroll-padding-block": "[auto|<length-percentage>]{1,2}",
		"scroll-padding-block-end": "auto|<length-percentage>",
		"scroll-padding-block-start": "auto|<length-percentage>",
		"scroll-padding-bottom": "auto|<length-percentage>",
		"scroll-padding-inline": "[auto|<length-percentage>]{1,2}",
		"scroll-padding-inline-end": "auto|<length-percentage>",
		"scroll-padding-inline-start": "auto|<length-percentage>",
		"scroll-padding-left": "auto|<length-percentage>",
		"scroll-padding-right": "auto|<length-percentage>",
		"scroll-padding-top": "auto|<length-percentage>",
		"scroll-snap-align": "[none|start|end|center]{1,2}",
		"scroll-snap-coordinate": "none|<position>#",
		"scroll-snap-destination": "<position>",
		"scroll-snap-points-x": "none|repeat( <length-percentage> )",
		"scroll-snap-points-y": "none|repeat( <length-percentage> )",
		"scroll-snap-stop": "normal|always",
		"scroll-snap-type": "none|[x|y|block|inline|both] [mandatory|proximity]?",
		"scroll-snap-type-x": "none|mandatory|proximity",
		"scroll-snap-type-y": "none|mandatory|proximity",
		"scroll-target-group": "none|auto",
		"scroll-timeline": "[<'scroll-timeline-name'> <'scroll-timeline-axis'>?]#",
		"scroll-timeline-axis": "[block|inline|x|y]#",
		"scroll-timeline-name": "[none|<dashed-ident>]#",
		"scrollbar-color": "auto|<color>{2}",
		"scrollbar-gutter": "auto|stable&&both-edges?",
		"scrollbar-width": "auto|thin|none",
		"shape-image-threshold": "<opacity-value>",
		"shape-margin": "<length-percentage>",
		"shape-outside": "none|[<shape-box>||<basic-shape>]|<image>",
		"shape-rendering": "auto|optimizeSpeed|crispEdges|geometricPrecision",
		"speak-as": "normal|spell-out||digits||[literal-punctuation|no-punctuation]",
		"stop-color": "<'color'>",
		"stop-opacity": "<'opacity'>",
		stroke: "<paint>",
		"stroke-color": "<color>",
		"stroke-dasharray": "none|[<svg-length>+]#",
		"stroke-dashoffset": "<svg-length>",
		"stroke-linecap": "butt|round|square",
		"stroke-linejoin": "miter|round|bevel",
		"stroke-miterlimit": "<number-one-or-greater>",
		"stroke-opacity": "<'opacity'>",
		"stroke-width": "<svg-length>",
		"tab-size": "<integer>|<length>",
		"table-layout": "auto|fixed",
		"text-align": "start|end|left|right|center|justify|match-parent",
		"text-align-last": "auto|start|end|left|right|center|justify",
		"text-anchor": "start|middle|end",
		"text-autospace": "normal|<autospace>|auto",
		"text-box": "normal|<'text-box-trim'>||<'text-box-edge'>",
		"text-box-edge": "auto|<text-edge>",
		"text-box-trim": "none|trim-start|trim-end|trim-both",
		"text-combine-upright": "none|all|[digits <integer>?]",
		"text-decoration": "<'text-decoration-line'>||<'text-decoration-style'>||<'text-decoration-color'>||<'text-decoration-thickness'>",
		"text-decoration-color": "<color>",
		"text-decoration-inset": "<length>{1,2}|auto",
		"text-decoration-line": "none|[underline||overline||line-through||blink]|spelling-error|grammar-error",
		"text-decoration-skip": "none|[objects||[spaces|[leading-spaces||trailing-spaces]]||edges||box-decoration]",
		"text-decoration-skip-ink": "auto|all|none",
		"text-decoration-style": "solid|double|dotted|dashed|wavy",
		"text-decoration-thickness": "auto|from-font|<length>|<percentage>",
		"text-emphasis": "<'text-emphasis-style'>||<'text-emphasis-color'>",
		"text-emphasis-color": "<color>",
		"text-emphasis-position": "auto|[over|under]&&[right|left]?",
		"text-emphasis-style": "none|[[filled|open]||[dot|circle|double-circle|triangle|sesame]]|<string>",
		"text-indent": "<length-percentage>&&hanging?&&each-line?",
		"text-justify": "auto|inter-character|inter-word|none",
		"text-orientation": "mixed|upright|sideways",
		"text-overflow": "[clip|ellipsis|<string>]{1,2}",
		"text-rendering": "auto|optimizeSpeed|optimizeLegibility|geometricPrecision",
		"text-shadow": "none|<shadow-t>#",
		"text-size-adjust": "none|auto|<percentage>",
		"text-spacing-trim": "space-all|normal|space-first|trim-start",
		"text-transform": "none|[capitalize|uppercase|lowercase]||full-width||full-size-kana|math-auto",
		"text-underline-offset": "auto|<length>|<percentage>",
		"text-underline-position": "auto|from-font|[under||[left|right]]",
		"text-wrap": "<'text-wrap-mode'>||<'text-wrap-style'>",
		"text-wrap-mode": "wrap|nowrap",
		"text-wrap-style": "auto|balance|stable|pretty",
		"timeline-scope": "none|<dashed-ident>#",
		"timeline-trigger": "none|[<'timeline-trigger-name'> <'timeline-trigger-source'> <'timeline-trigger-range'> ['/' <'timeline-trigger-exit-range'>]?]#",
		"timeline-trigger-name": "none|<dashed-ident>#",
		"timeline-trigger-exit-range": "[<'timeline-trigger-exit-range-start'> <'timeline-trigger-exit-range-end'>?]#",
		"timeline-trigger-exit-range-end": "[auto|normal|<length-percentage>|<timeline-range-name> <length-percentage>?]#",
		"timeline-trigger-exit-range-start": "[auto|normal|<length-percentage>|<timeline-range-name> <length-percentage>?]#",
		"timeline-trigger-range": "[<'timeline-trigger-range-start'> <'timeline-trigger-range-end'>?]#",
		"timeline-trigger-range-end": "[normal|<length-percentage>|<timeline-range-name> <length-percentage>?]#",
		"timeline-trigger-range-start": "[normal|<length-percentage>|<timeline-range-name> <length-percentage>?]#",
		"timeline-trigger-source": "<single-animation-timeline>#",
		top: "auto|<length-percentage>|<anchor()>|<anchor-size()>",
		"touch-action": "auto|none|[[pan-x|pan-left|pan-right]||[pan-y|pan-up|pan-down]||pinch-zoom]|manipulation",
		transform: "none|<transform-list>",
		"transform-box": "content-box|border-box|fill-box|stroke-box|view-box",
		"transform-origin": "[<length-percentage>|left|center|right|top|bottom]|[[<length-percentage>|left|center|right]&&[<length-percentage>|top|center|bottom]] <length>?",
		"transform-style": "flat|preserve-3d",
		transition: "<single-transition>#",
		"transition-behavior": "<transition-behavior-value>#",
		"transition-delay": "<time>#",
		"transition-duration": "<time>#",
		"transition-property": "none|<single-transition-property>#",
		"transition-timing-function": "<easing-function>#",
		translate: "none|<length-percentage> [<length-percentage> <length>?]?",
		"trigger-scope": "none|all|<dashed-ident>#",
		"unicode-bidi": "normal|embed|isolate|bidi-override|isolate-override|plaintext|-moz-isolate|-moz-isolate-override|-moz-plaintext|-webkit-isolate|-webkit-isolate-override|-webkit-plaintext",
		"user-select": "auto|text|none|all",
		"vector-effect": "none|non-scaling-stroke|non-scaling-size|non-rotation|fixed-position",
		"vertical-align": "baseline|sub|super|text-top|text-bottom|middle|top|bottom|<percentage>|<length>",
		"view-timeline": "[<'view-timeline-name'> [<'view-timeline-axis'>||<'view-timeline-inset'>]?]#",
		"view-timeline-axis": "[block|inline|x|y]#",
		"view-timeline-inset": "[[auto|<length-percentage>]{1,2}]#",
		"view-timeline-name": "[none|<dashed-ident>]#",
		"view-transition-class": "none|<custom-ident>+",
		"view-transition-name": "none|<custom-ident>|match-element",
		visibility: "visible|hidden|collapse",
		"white-space": "normal|pre|pre-wrap|pre-line|<'white-space-collapse'>||<'text-wrap-mode'>",
		"white-space-collapse": "collapse|preserve|preserve-breaks|preserve-spaces|break-spaces",
		widows: "<integer>",
		width: "auto|<length-percentage [0,∞]>|min-content|max-content|fit-content|fit-content( <length-percentage [0,∞]> )|<calc-size()>|<anchor-size()>|stretch|<-non-standard-size>",
		"will-change": "auto|<animateable-feature>#",
		"word-break": "normal|break-all|keep-all|break-word|auto-phrase",
		"word-spacing": "normal|<length>",
		"word-wrap": "normal|break-word",
		"writing-mode": "horizontal-tb|vertical-rl|vertical-lr|sideways-rl|sideways-lr|<svg-writing-mode>",
		x: "<length>|<percentage>",
		y: "<length>|<percentage>",
		"z-index": "auto|<integer>",
		zoom: "normal|reset|<number [0,∞]>||<percentage [0,∞]>",
		"-moz-background-clip": "padding|border",
		"-moz-border-radius-bottomleft": "<'border-bottom-left-radius'>",
		"-moz-border-radius-bottomright": "<'border-bottom-right-radius'>",
		"-moz-border-radius-topleft": "<'border-top-left-radius'>",
		"-moz-border-radius-topright": "<'border-bottom-right-radius'>",
		"-moz-control-character-visibility": "visible|hidden",
		"-moz-osx-font-smoothing": "auto|grayscale",
		"-moz-user-select": "none|text|all|-moz-none",
		"-ms-flex-align": "start|end|center|baseline|stretch",
		"-ms-flex-item-align": "auto|start|end|center|baseline|stretch",
		"-ms-flex-line-pack": "start|end|center|justify|distribute|stretch",
		"-ms-flex-negative": "<'flex-shrink'>",
		"-ms-flex-pack": "start|end|center|justify|distribute",
		"-ms-flex-order": "<integer>",
		"-ms-flex-positive": "<'flex-grow'>",
		"-ms-flex-preferred-size": "<'flex-basis'>",
		"-ms-interpolation-mode": "nearest-neighbor|bicubic",
		"-ms-grid-column-align": "start|end|center|stretch",
		"-ms-grid-row-align": "start|end|center|stretch",
		"-ms-hyphenate-limit-last": "none|always|column|page|spread",
		"-webkit-background-clip": "[<visual-box>|border|padding|content|text]#",
		"-webkit-column-break-after": "always|auto|avoid",
		"-webkit-column-break-before": "always|auto|avoid",
		"-webkit-column-break-inside": "always|auto|avoid",
		"-webkit-font-smoothing": "auto|none|antialiased|subpixel-antialiased",
		"-webkit-mask-box-image": "[<url>|<gradient>|none] [<length-percentage>{4} <-webkit-mask-box-repeat>{2}]?",
		"-webkit-print-color-adjust": "economy|exact",
		"-webkit-text-security": "none|circle|disc|square",
		"-webkit-user-drag": "none|element|auto",
		behavior: "<url>+",
		cue: "<'cue-before'> <'cue-after'>?",
		"cue-after": "<url> <decibel>?|none",
		"cue-before": "<url> <decibel>?|none",
		"glyph-orientation-horizontal": "<angle>",
		"glyph-orientation-vertical": "<angle>",
		kerning: "auto|<svg-length>",
		pause: "<'pause-before'> <'pause-after'>?",
		"pause-after": "<time>|none|x-weak|weak|medium|strong|x-strong",
		"pause-before": "<time>|none|x-weak|weak|medium|strong|x-strong",
		"position-try-options": "<'position-try-fallbacks'>",
		rest: "<'rest-before'> <'rest-after'>?",
		"rest-after": "<time>|none|x-weak|weak|medium|strong|x-strong",
		"rest-before": "<time>|none|x-weak|weak|medium|strong|x-strong",
		speak: "auto|never|always",
		"voice-balance": "<number>|left|center|right|leftwards|rightwards",
		"voice-duration": "auto|<time>",
		"voice-family": "[[<family-name>|<generic-voice>] ,]* [<family-name>|<generic-voice>]|preserve",
		"voice-pitch": "<frequency>&&absolute|[[x-low|low|medium|high|x-high]||[<frequency>|<semitones>|<percentage>]]",
		"voice-range": "<frequency>&&absolute|[[x-low|low|medium|high|x-high]||[<frequency>|<semitones>|<percentage>]]",
		"voice-rate": "[normal|x-slow|slow|medium|fast|x-fast]||<percentage>",
		"voice-stress": "normal|strong|moderate|none|reduced",
		"voice-volume": "silent|[[x-soft|soft|medium|loud|x-loud]||<decibel>]",
		"white-space-trim": "none|discard-before||discard-after||discard-inner"
	},
	atrules: {
		charset: {
			prelude: "<string>",
			descriptors: null
		},
		"counter-style": {
			prelude: "<counter-style-name>",
			descriptors: {
				"additive-symbols": "[<integer [0,∞]>&&<symbol>]#",
				fallback: "<counter-style-name>",
				negative: "<symbol> <symbol>?",
				pad: "<integer [0,∞]>&&<symbol>",
				prefix: "<symbol>",
				range: "[[<integer>|infinite]{2}]#|auto",
				"speak-as": "auto|bullets|numbers|words|spell-out|<counter-style-name>",
				suffix: "<symbol>",
				symbols: "<symbol>+",
				system: "cyclic|numeric|alphabetic|symbolic|additive|[fixed <integer>?]|[extends <counter-style-name>]"
			}
		},
		container: {
			prelude: "[<container-name>]? <container-condition>",
			descriptors: null
		},
		document: {
			prelude: "[<url>|url-prefix( <string> )|domain( <string> )|media-document( <string> )|regexp( <string> )]#",
			descriptors: null
		},
		"font-face": {
			prelude: null,
			descriptors: {
				"ascent-override": "normal|<percentage>",
				"descent-override": "normal|<percentage>",
				"font-display": "auto|block|swap|fallback|optional",
				"font-family": "<family-name>",
				"font-feature-settings": "normal|<feature-tag-value>#",
				"font-stretch": "<font-stretch-absolute>{1,2}",
				"font-style": "normal|italic|oblique <angle>{0,2}",
				"font-variation-settings": "normal|[<string> <number>]#",
				"font-weight": "<font-weight-absolute>{1,2}",
				"line-gap-override": "normal|<percentage>",
				"size-adjust": "<percentage>",
				src: "[<url> [format( <string># )]?|local( <family-name> )]#",
				"unicode-range": "<urange>#"
			}
		},
		"font-feature-values": {
			prelude: "<family-name>#",
			descriptors: null
		},
		"font-palette-values": {
			prelude: "<dashed-ident>",
			descriptors: {
				"base-palette": "light|dark|<integer [0,∞]>",
				"font-family": "<family-name>#",
				"override-colors": "[<integer [0,∞]> <color>]#"
			}
		},
		import: {
			prelude: "[<string>|<url>] [layer|layer( <layer-name> )]? [supports( [<supports-condition>|<declaration>] )]? <media-query-list>?",
			descriptors: null
		},
		keyframes: {
			prelude: "<keyframes-name>",
			descriptors: null
		},
		layer: {
			prelude: "[<layer-name>#|<layer-name>?]",
			descriptors: null
		},
		media: {
			prelude: "<media-query-list>",
			descriptors: null
		},
		namespace: {
			prelude: "<namespace-prefix>? [<string>|<url>]",
			descriptors: null
		},
		page: {
			prelude: "<page-selector-list>",
			descriptors: {
				bleed: "auto|<length>",
				marks: "none|[crop||cross]",
				"page-orientation": "upright|rotate-left|rotate-right",
				size: "<length [0,∞]>{1,2}|auto|[<page-size>||[portrait|landscape]]"
			}
		},
		"position-try": {
			prelude: "<dashed-ident>",
			descriptors: {
				top: "<'top'>",
				left: "<'left'>",
				bottom: "<'bottom'>",
				right: "<'right'>",
				"inset-block-start": "<'inset-block-start'>",
				"inset-block-end": "<'inset-block-end'>",
				"inset-inline-start": "<'inset-inline-start'>",
				"inset-inline-end": "<'inset-inline-end'>",
				"inset-block": "<'inset-block'>",
				"inset-inline": "<'inset-inline'>",
				inset: "<'inset'>",
				"margin-top": "<'margin-top'>",
				"margin-left": "<'margin-left'>",
				"margin-bottom": "<'margin-bottom'>",
				"margin-right": "<'margin-right'>",
				"margin-block-start": "<'margin-block-start'>",
				"margin-block-end": "<'margin-block-end'>",
				"margin-inline-start": "<'margin-inline-start'>",
				"margin-inline-end": "<'margin-inline-end'>",
				margin: "<'margin'>",
				"margin-block": "<'margin-block'>",
				"margin-inline": "<'margin-inline'>",
				width: "<'width'>",
				height: "<'height'>",
				"min-width": "<'min-width'>",
				"min-height": "<'min-height'>",
				"max-width": "<'max-width'>",
				"max-height": "<'max-height'>",
				"block-size": "<'block-size'>",
				"inline-size": "<'inline-size'>",
				"min-block-size": "<'min-block-size'>",
				"min-inline-size": "<'min-inline-size'>",
				"max-block-size": "<'max-block-size'>",
				"max-inline-size": "<'max-inline-size'>",
				"align-self": "<'align-self'>|anchor-center",
				"justify-self": "<'justify-self'>|anchor-center"
			}
		},
		property: {
			prelude: "<custom-property-name>",
			descriptors: {
				inherits: "true|false",
				"initial-value": "<declaration-value>?",
				syntax: "<string>"
			}
		},
		scope: {
			prelude: "[( <scope-start> )]? [to ( <scope-end> )]?",
			descriptors: null
		},
		"starting-style": {
			prelude: null,
			descriptors: null
		},
		supports: {
			prelude: "<supports-condition>",
			descriptors: null
		},
		"view-transition": {
			prelude: null,
			descriptors: {
				navigation: "auto|none",
				types: "none|<custom-ident>+"
			}
		},
		"font-features-values": {
			prelude: "[<string>|<custom-ident>]+",
			descriptors: { "font-display": "auto|block|swap|fallback|optional" }
		}
	}
}, al = /* @__PURE__ */ s({
	generate: () => gl,
	name: () => pl,
	parse: () => hl,
	structure: () => ml
}), X = 43, Z = 45, ol = 110, sl = !0, cl = !1;
function ll(e, t) {
	let n = this.tokenStart + e, r = this.charCodeAt(n);
	for ((r === X || r === Z) && (t && this.error("Number sign is not allowed"), n++); n < this.tokenEnd; n++) L(this.charCodeAt(n)) || this.error("Integer is expected", n);
}
function ul(e) {
	return ll.call(this, 0, e);
}
function dl(e, t) {
	if (!this.cmpChar(this.tokenStart + e, t)) {
		let n = "";
		switch (t) {
			case ol:
				n = "N is expected";
				break;
			case Z: n = "HyphenMinus is expected";
		}
		this.error(n, this.tokenStart + e);
	}
}
function fl() {
	let e = 0, t = 0, n = this.tokenType;
	for (; n === 13 || n === 25;) n = this.lookupType(++e);
	if (n !== 10) {
		if (this.isDelim(X, e) || this.isDelim(Z, e)) {
			t = this.isDelim(X, e) ? X : Z;
			do
				n = this.lookupType(++e);
			while (n === 13 || n === 25);
			n !== 10 && (this.skip(e), ul.call(this, sl));
		} else return null;
	}
	return e > 0 && this.skip(e), t === 0 && (n = this.charCodeAt(this.tokenStart), n !== X && n !== Z && this.error("Number sign is expected")), ul.call(this, t !== 0), t === Z ? "-" + this.consume(10) : this.consume(10);
}
var pl = "AnPlusB", ml = {
	a: [String, null],
	b: [String, null]
};
function hl() {
	let e = this.tokenStart, t = null, n = null;
	if (this.tokenType === 10) ul.call(this, cl), n = this.consume(10);
	else if (this.tokenType === 1 && this.cmpChar(this.tokenStart, Z)) switch (t = "-1", dl.call(this, 1, ol), this.tokenEnd - this.tokenStart) {
		case 2:
			this.next(), n = fl.call(this);
			break;
		case 3:
			dl.call(this, 2, Z), this.next(), this.skipSC(), ul.call(this, sl), n = "-" + this.consume(10);
			break;
		default: dl.call(this, 2, Z), ll.call(this, 3, sl), this.next(), n = this.substrToCursor(e + 2);
	}
	else if (this.tokenType === 1 || this.isDelim(X) && this.lookupType(1) === 1) {
		let r = 0;
		switch (t = "1", this.isDelim(X) && (r = 1, this.next()), dl.call(this, 0, ol), this.tokenEnd - this.tokenStart) {
			case 1:
				this.next(), n = fl.call(this);
				break;
			case 2:
				dl.call(this, 1, Z), this.next(), this.skipSC(), ul.call(this, sl), n = "-" + this.consume(10);
				break;
			default: dl.call(this, 1, Z), ll.call(this, 2, sl), this.next(), n = this.substrToCursor(e + r + 1);
		}
	} else if (this.tokenType === 12) {
		let r = this.charCodeAt(this.tokenStart), i = r === X || r === Z, a = this.tokenStart + i;
		for (; a < this.tokenEnd && L(this.charCodeAt(a)); a++);
		a === this.tokenStart + i && this.error("Integer is expected", this.tokenStart + i), dl.call(this, a - this.tokenStart, ol), t = this.substring(e, a), a + 1 === this.tokenEnd ? (this.next(), n = fl.call(this)) : (dl.call(this, a - this.tokenStart + 1, Z), a + 2 === this.tokenEnd ? (this.next(), this.skipSC(), ul.call(this, sl), n = "-" + this.consume(10)) : (ll.call(this, a - this.tokenStart + 2, sl), this.next(), n = this.substrToCursor(a + 1)));
	} else this.error();
	return t !== null && t.charCodeAt(0) === X && (t = t.substr(1)), n !== null && n.charCodeAt(0) === X && (n = n.substr(1)), {
		type: "AnPlusB",
		loc: this.getLocation(e, this.tokenStart),
		a: t,
		b: n
	};
}
function gl(e) {
	if (e.a) {
		let t = e.a === "+1" && "n" || e.a === "1" && "n" || e.a === "-1" && "-n" || e.a + "n";
		if (e.b) {
			let n = e.b[0] === "-" || e.b[0] === "+" ? e.b : "+" + e.b;
			this.tokenize(t + n);
		} else this.tokenize(t);
	} else this.tokenize(e.b);
}
// ../node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/node/Atrule.js
var _l = /* @__PURE__ */ s({
	generate: () => wl,
	name: () => bl,
	parse: () => Cl,
	structure: () => Sl,
	walkContext: () => xl
});
function vl() {
	return this.Raw(this.consumeUntilLeftCurlyBracketOrSemicolon, !0);
}
function yl() {
	for (let e = 1, t; t = this.lookupType(e); e++) {
		if (t === 24) return !0;
		if (t === 23 || t === 3) return !1;
	}
	return !1;
}
var bl = "Atrule", xl = "atrule", Sl = {
	name: String,
	prelude: [
		"AtrulePrelude",
		"Raw",
		null
	],
	block: ["Block", null]
};
function Cl(e = !1) {
	let t = this.tokenStart, n, r, i = null, a = null;
	switch (this.eat(3), n = this.substrToCursor(t + 1), r = n.toLowerCase(), this.skipSC(), this.eof === !1 && this.tokenType !== 23 && this.tokenType !== 17 && (i = this.parseAtrulePrelude ? this.parseWithFallback(this.AtrulePrelude.bind(this, n, e), vl) : vl.call(this, this.tokenIndex), this.skipSC()), this.tokenType) {
		case 17:
			this.next();
			break;
		case 23: a = hasOwnProperty.call(this.atrule, r) && typeof this.atrule[r].block == "function" ? this.atrule[r].block.call(this, e) : this.Block(yl.call(this));
	}
	return {
		type: "Atrule",
		loc: this.getLocation(t, this.tokenStart),
		name: n,
		prelude: i,
		block: a
	};
}
function wl(e) {
	this.token(3, "@" + e.name), e.prelude !== null && this.node(e.prelude), e.block ? this.node(e.block) : this.token(17, ";");
}
// ../node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/node/AtrulePrelude.js
var Tl = /* @__PURE__ */ s({
	generate: () => Al,
	name: () => El,
	parse: () => kl,
	structure: () => Ol,
	walkContext: () => Dl
}), El = "AtrulePrelude", Dl = "atrulePrelude", Ol = { children: [[]] };
function kl(e) {
	let t = null;
	return e !== null && (e = e.toLowerCase()), this.skipSC(), t = hasOwnProperty.call(this.atrule, e) && typeof this.atrule[e].prelude == "function" ? this.atrule[e].prelude.call(this) : this.readSequence(this.scope.AtrulePrelude), this.skipSC(), this.eof !== !0 && this.tokenType !== 23 && this.tokenType !== 17 && this.error("Semicolon or block is expected"), {
		type: "AtrulePrelude",
		loc: this.getLocationFromList(t),
		children: t
	};
}
function Al(e) {
	this.children(e);
}
// ../node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/node/AttributeSelector.js
var jl = /* @__PURE__ */ s({
	generate: () => Ul,
	name: () => Bl,
	parse: () => Hl,
	structure: () => Vl
}), Ml = 36, Nl = 42, Pl = 61, Fl = 94, Il = 124, Ll = 126;
function Rl() {
	this.eof && this.error("Unexpected end of input");
	let e = this.tokenStart, t = !1;
	return this.isDelim(Nl) ? (t = !0, this.next()) : this.isDelim(Il) || this.eat(1), this.isDelim(Il) ? this.charCodeAt(this.tokenStart + 1) === Pl ? t && this.error("Identifier is expected", this.tokenEnd) : (this.next(), this.eat(1)) : t && this.error("Vertical line is expected"), {
		type: "Identifier",
		loc: this.getLocation(e, this.tokenStart),
		name: this.substrToCursor(e)
	};
}
function zl() {
	let e = this.tokenStart, t = this.charCodeAt(e);
	return t !== Pl && t !== Ll && t !== Fl && t !== Ml && t !== Nl && t !== Il && this.error("Attribute selector (=, ~=, ^=, $=, *=, |=) is expected"), this.next(), t !== Pl && (this.isDelim(Pl) || this.error("Equal sign is expected"), this.next()), this.substrToCursor(e);
}
var Bl = "AttributeSelector", Vl = {
	name: "Identifier",
	matcher: [String, null],
	value: [
		"String",
		"Identifier",
		null
	],
	flags: [String, null]
};
function Hl() {
	let e = this.tokenStart, t, n = null, r = null, i = null;
	return this.eat(19), this.skipSC(), t = Rl.call(this), this.skipSC(), this.tokenType !== 20 && (this.tokenType !== 1 && (n = zl.call(this), this.skipSC(), r = this.tokenType === 5 ? this.String() : this.Identifier(), this.skipSC()), this.tokenType === 1 && (i = this.consume(1), this.skipSC())), this.eat(20), {
		type: "AttributeSelector",
		loc: this.getLocation(e, this.tokenStart),
		name: t,
		matcher: n,
		value: r,
		flags: i
	};
}
function Ul(e) {
	this.token(9, "["), this.node(e.name), e.matcher !== null && (this.tokenize(e.matcher), this.node(e.value)), e.flags !== null && this.token(1, e.flags), this.token(9, "]");
}
// ../node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/node/Block.js
var Wl = /* @__PURE__ */ s({
	generate: () => eu,
	name: () => Xl,
	parse: () => $l,
	structure: () => Ql,
	walkContext: () => Zl
}), Gl = 38;
function Kl() {
	return this.Raw(null, !0);
}
function ql() {
	return this.parseWithFallback(this.Rule, Kl);
}
function Jl() {
	return this.Raw(this.consumeUntilSemicolonIncluded, !0);
}
function Yl() {
	if (this.tokenType === 17) return Jl.call(this, this.tokenIndex);
	let e = this.parseWithFallback(this.Declaration, Jl);
	return this.tokenType === 17 && this.next(), e;
}
var Xl = "Block", Zl = "block", Ql = { children: [[
	"Atrule",
	"Rule",
	"Declaration"
]] };
function $l(e) {
	let t = e ? Yl : ql, n = this.tokenStart, r = this.createList();
	this.eat(23);
	scan: for (; !this.eof;) switch (this.tokenType) {
		case 24: break scan;
		case 13:
		case 25:
			this.next();
			break;
		case 3:
			r.push(this.parseWithFallback(this.Atrule.bind(this, e), Kl));
			break;
		default: e && this.isDelim(Gl) ? r.push(ql.call(this)) : r.push(t.call(this));
	}
	return this.eof || this.eat(24), {
		type: "Block",
		loc: this.getLocation(n, this.tokenStart),
		children: r
	};
}
function eu(e) {
	this.token(23, "{"), this.children(e, (e) => {
		e.type === "Declaration" && this.token(17, ";");
	}), this.token(24, "}");
}
// ../node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/node/Brackets.js
var tu = /* @__PURE__ */ s({
	generate: () => au,
	name: () => nu,
	parse: () => iu,
	structure: () => ru
}), nu = "Brackets", ru = { children: [[]] };
function iu(e, t) {
	let n = this.tokenStart, r = null;
	return this.eat(19), r = e.call(this, t), this.eof || this.eat(20), {
		type: "Brackets",
		loc: this.getLocation(n, this.tokenStart),
		children: r
	};
}
function au(e) {
	this.token(9, "["), this.children(e), this.token(9, "]");
}
// ../node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/node/CDC.js
var ou = /* @__PURE__ */ s({
	generate: () => lu,
	name: () => "CDC",
	parse: () => cu,
	structure: () => su
}), su = [];
function cu() {
	let e = this.tokenStart;
	return this.eat(15), {
		type: "CDC",
		loc: this.getLocation(e, this.tokenStart)
	};
}
function lu() {
	this.token(15, "-->");
}
// ../node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/node/CDO.js
var uu = /* @__PURE__ */ s({
	generate: () => pu,
	name: () => "CDO",
	parse: () => fu,
	structure: () => du
}), du = [];
function fu() {
	let e = this.tokenStart;
	return this.eat(14), {
		type: "CDO",
		loc: this.getLocation(e, this.tokenStart)
	};
}
function pu() {
	this.token(14, "<!--");
}
// ../node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/node/ClassSelector.js
var mu = /* @__PURE__ */ s({
	generate: () => yu,
	name: () => gu,
	parse: () => vu,
	structure: () => _u
}), hu = 46, gu = "ClassSelector", _u = { name: String };
function vu() {
	return this.eatDelim(hu), {
		type: "ClassSelector",
		loc: this.getLocation(this.tokenStart - 1, this.tokenEnd),
		name: this.consume(1)
	};
}
function yu(e) {
	this.token(9, "."), this.token(1, e.name);
}
// ../node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/node/Combinator.js
var bu = /* @__PURE__ */ s({
	generate: () => Ou,
	name: () => Tu,
	parse: () => Du,
	structure: () => Eu
}), xu = 43, Su = 47, Cu = 62, wu = 126, Tu = "Combinator", Eu = { name: String };
function Du() {
	let e = this.tokenStart, t;
	switch (this.tokenType) {
		case 13:
			t = " ";
			break;
		case 9:
			switch (this.charCodeAt(this.tokenStart)) {
				case Cu:
				case xu:
				case wu:
					this.next();
					break;
				case Su:
					this.next(), this.eatIdent("deep"), this.eatDelim(Su);
					break;
				default: this.error("Combinator is expected");
			}
			t = this.substrToCursor(e);
	}
	return {
		type: "Combinator",
		loc: this.getLocation(e, this.tokenStart),
		name: t
	};
}
function Ou(e) {
	this.tokenize(e.name);
}
// ../node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/node/Comment.js
var ku = /* @__PURE__ */ s({
	generate: () => Fu,
	name: () => Mu,
	parse: () => Pu,
	structure: () => Nu
}), Au = 42, ju = 47, Mu = "Comment", Nu = { value: String };
function Pu() {
	let e = this.tokenStart, t = this.tokenEnd;
	return this.eat(25), t - e + 2 >= 2 && this.charCodeAt(t - 2) === Au && this.charCodeAt(t - 1) === ju && (t -= 2), {
		type: "Comment",
		loc: this.getLocation(e, this.tokenStart),
		value: this.substring(e + 2, t)
	};
}
function Fu(e) {
	this.token(25, "/*" + e.value + "*/");
}
// ../node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/node/Condition.js
var Iu = /* @__PURE__ */ s({
	generate: () => Uu,
	name: () => Ru,
	parse: () => Hu,
	structure: () => zu
}), Lu = /* @__PURE__ */ new Set([
	16,
	22,
	0
]), Ru = "Condition", zu = {
	kind: String,
	children: [[
		"Identifier",
		"Feature",
		"FeatureFunction",
		"FeatureRange",
		"SupportsDeclaration"
	]]
};
function Bu(e) {
	return this.lookupTypeNonSC(1) === 1 && Lu.has(this.lookupTypeNonSC(2)) ? this.Feature(e) : this.FeatureRange(e);
}
var Vu = {
	media: Bu,
	container: Bu,
	supports() {
		return this.SupportsDeclaration();
	}
};
function Hu(e = "media") {
	let t = this.createList();
	scan: for (; !this.eof;) switch (this.tokenType) {
		case 25:
		case 13:
			this.next();
			continue;
		case 1:
			t.push(this.Identifier());
			break;
		case 21: {
			let n = this.parseWithFallback(() => Vu[e].call(this, e), () => null);
			n ||= this.parseWithFallback(() => {
				this.eat(21);
				let t = this.Condition(e);
				return this.eat(22), t;
			}, () => this.GeneralEnclosed(e)), t.push(n);
			break;
		}
		case 2: {
			let n = this.parseWithFallback(() => this.FeatureFunction(e), () => null);
			n ||= this.GeneralEnclosed(e), t.push(n);
			break;
		}
		default: break scan;
	}
	return t.isEmpty && this.error("Condition is expected"), {
		type: "Condition",
		loc: this.getLocationFromList(t),
		kind: e,
		children: t
	};
}
function Uu(e) {
	e.children.forEach((e) => {
		e.type === "Condition" ? (this.token(21, "("), this.node(e), this.token(22, ")")) : this.node(e);
	});
}
// ../node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/node/Declaration.js
var Wu = /* @__PURE__ */ s({
	generate: () => ad,
	name: () => td,
	parse: () => id,
	structure: () => rd,
	walkContext: () => nd
}), Gu = 33, Ku = 35, qu = 36, Ju = 38, Yu = 42, Xu = 43, Zu = 47;
function Qu() {
	return this.Raw(this.consumeUntilExclamationMarkOrSemicolon, !0);
}
function $u() {
	return this.Raw(this.consumeUntilExclamationMarkOrSemicolon, !1);
}
function ed() {
	let e = this.tokenIndex, t = this.Value();
	return t.type !== "Raw" && this.eof === !1 && this.tokenType !== 17 && this.isDelim(Gu) === !1 && this.isBalanceEdge(e) === !1 && this.error(), t;
}
var td = "Declaration", nd = "declaration", rd = {
	important: [Boolean, String],
	property: String,
	value: ["Value", "Raw"]
};
function id() {
	let e = this.tokenStart, t = this.tokenIndex, n = od.call(this), r = Ua(n), i = r ? this.parseCustomProperty : this.parseValue, a = r ? $u : Qu, o = !1, s;
	this.skipSC(), this.eat(16);
	let c = this.tokenIndex;
	if (r || this.skipSC(), s = i ? this.parseWithFallback(ed, a) : a.call(this, this.tokenIndex), r && s.type === "Value" && s.children.isEmpty) {
		for (let e = c - this.tokenIndex; e <= 0; e++) if (this.lookupType(e) === 13) {
			s.children.appendData({
				type: "WhiteSpace",
				loc: null,
				value: " "
			});
			break;
		}
	}
	return this.isDelim(Gu) && (o = sd.call(this), this.skipSC()), this.eof === !1 && this.tokenType !== 17 && this.isBalanceEdge(t) === !1 && this.error(), {
		type: "Declaration",
		loc: this.getLocation(e, this.tokenStart),
		important: o,
		property: n,
		value: s
	};
}
function ad(e) {
	this.token(1, e.property), this.token(16, ":"), this.node(e.value), e.important && (this.token(9, "!"), this.token(1, e.important === !0 ? "important" : e.important));
}
function od() {
	let e = this.tokenStart;
	if (this.tokenType === 9) switch (this.charCodeAt(this.tokenStart)) {
		case Yu:
		case qu:
		case Xu:
		case Ku:
		case Ju:
			this.next();
			break;
		case Zu: this.next(), this.isDelim(Zu) && this.next();
	}
	return this.tokenType === 4 ? this.eat(4) : this.eat(1), this.substrToCursor(e);
}
function sd() {
	this.eat(9), this.skipSC();
	let e = this.consume(1);
	return e === "important" || e;
}
// ../node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/node/DeclarationList.js
var cd = /* @__PURE__ */ s({
	generate: () => md,
	name: () => dd,
	parse: () => pd,
	structure: () => fd
}), ld = 38;
function ud() {
	return this.Raw(this.consumeUntilSemicolonIncluded, !0);
}
var dd = "DeclarationList", fd = { children: [[
	"Declaration",
	"Atrule",
	"Rule"
]] };
function pd() {
	let e = this.createList();
	scan: for (; !this.eof;) switch (this.tokenType) {
		case 13:
		case 25:
		case 17:
			this.next();
			break;
		case 3:
			e.push(this.parseWithFallback(this.Atrule.bind(this, !0), ud));
			break;
		default: this.isDelim(ld) ? e.push(this.parseWithFallback(this.Rule, ud)) : e.push(this.parseWithFallback(this.Declaration, ud));
	}
	return {
		type: "DeclarationList",
		loc: this.getLocationFromList(e),
		children: e
	};
}
function md(e) {
	this.children(e, (e) => {
		e.type === "Declaration" && this.token(17, ";");
	});
}
// ../node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/node/Dimension.js
var hd = /* @__PURE__ */ s({
	generate: () => yd,
	name: () => gd,
	parse: () => vd,
	structure: () => _d
}), gd = "Dimension", _d = {
	value: String,
	unit: String
};
function vd() {
	let e = this.tokenStart, t = this.consumeNumber(12);
	return {
		type: "Dimension",
		loc: this.getLocation(e, this.tokenStart),
		value: t,
		unit: this.substring(e + t.length, this.tokenStart)
	};
}
function yd(e) {
	this.token(12, e.value + e.unit);
}
// ../node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/node/Feature.js
var bd = /* @__PURE__ */ s({
	generate: () => Td,
	name: () => Sd,
	parse: () => wd,
	structure: () => Cd
}), xd = 47, Sd = "Feature", Cd = {
	kind: String,
	name: String,
	value: [
		"Identifier",
		"Number",
		"Dimension",
		"Ratio",
		"Function",
		null
	]
};
function wd(e) {
	let t = this.tokenStart, n, r = null;
	if (this.eat(21), this.skipSC(), n = this.consume(1), this.skipSC(), this.tokenType !== 22) {
		switch (this.eat(16), this.skipSC(), this.tokenType) {
			case 10:
				r = this.lookupNonWSType(1) === 9 ? this.Ratio() : this.Number();
				break;
			case 12:
				r = this.Dimension();
				break;
			case 1:
				r = this.Identifier();
				break;
			case 2:
				r = this.parseWithFallback(() => {
					let e = this.Function(this.readSequence, this.scope.Value);
					return this.skipSC(), this.isDelim(xd) && this.error(), e;
				}, () => this.Ratio());
				break;
			default: this.error("Number, dimension, ratio or identifier is expected");
		}
		this.skipSC();
	}
	return this.eof || this.eat(22), {
		type: "Feature",
		loc: this.getLocation(t, this.tokenStart),
		kind: e,
		name: n,
		value: r
	};
}
function Td(e) {
	this.token(21, "("), this.token(1, e.name), e.value !== null && (this.token(16, ":"), this.node(e.value)), this.token(22, ")");
}
// ../node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/node/FeatureFunction.js
var Ed = /* @__PURE__ */ s({
	generate: () => jd,
	name: () => Dd,
	parse: () => Ad,
	structure: () => Od
}), Dd = "FeatureFunction", Od = {
	kind: String,
	feature: String,
	value: ["Declaration", "Selector"]
};
function kd(e, t) {
	let n = (this.features[e] || {})[t];
	return typeof n != "function" && this.error(`Unknown feature ${t}()`), n;
}
function Ad(e = "unknown") {
	let t = this.tokenStart, n = this.consumeFunctionName(), r = kd.call(this, e, n.toLowerCase());
	this.skipSC();
	let i = this.parseWithFallback(() => {
		let e = this.tokenIndex, t = r.call(this);
		return this.eof === !1 && this.isBalanceEdge(e) === !1 && this.error(), t;
	}, () => this.Raw(null, !1));
	return this.eof || this.eat(22), {
		type: "FeatureFunction",
		loc: this.getLocation(t, this.tokenStart),
		kind: e,
		feature: n,
		value: i
	};
}
function jd(e) {
	this.token(2, e.feature + "("), this.node(e.value), this.token(22, ")");
}
// ../node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/node/FeatureRange.js
var Md = /* @__PURE__ */ s({
	generate: () => Hd,
	name: () => Ld,
	parse: () => Vd,
	structure: () => Rd
}), Nd = 47, Pd = 60, Fd = 61, Id = 62, Ld = "FeatureRange", Rd = {
	kind: String,
	left: [
		"Identifier",
		"Number",
		"Dimension",
		"Ratio",
		"Function"
	],
	leftComparison: String,
	middle: [
		"Identifier",
		"Number",
		"Dimension",
		"Ratio",
		"Function"
	],
	rightComparison: [String, null],
	right: [
		"Identifier",
		"Number",
		"Dimension",
		"Ratio",
		"Function",
		null
	]
};
function zd() {
	switch (this.skipSC(), this.tokenType) {
		case 10: return this.isDelim(Nd, this.lookupOffsetNonSC(1)) ? this.Ratio() : this.Number();
		case 12: return this.Dimension();
		case 1: return this.Identifier();
		case 2: return this.parseWithFallback(() => {
			let e = this.Function(this.readSequence, this.scope.Value);
			return this.skipSC(), this.isDelim(Nd) && this.error(), e;
		}, () => this.Ratio());
		default: this.error("Number, dimension, ratio or identifier is expected");
	}
}
function Bd(e) {
	if (this.skipSC(), this.isDelim(Pd) || this.isDelim(Id)) {
		let e = this.source[this.tokenStart];
		return this.next(), this.isDelim(Fd) ? (this.next(), e + "=") : e;
	}
	if (this.isDelim(Fd)) return "=";
	this.error(`Expected ${e ? "\":\", " : ""}"<", ">", "=" or ")"`);
}
function Vd(e = "unknown") {
	let t = this.tokenStart;
	this.skipSC(), this.eat(21);
	let n = zd.call(this), r = Bd.call(this, n.type === "Identifier"), i = zd.call(this), a = null, o = null;
	return this.lookupNonWSType(0) !== 22 && (a = Bd.call(this), o = zd.call(this)), this.skipSC(), this.eat(22), {
		type: "FeatureRange",
		loc: this.getLocation(t, this.tokenStart),
		kind: e,
		left: n,
		leftComparison: r,
		middle: i,
		rightComparison: a,
		right: o
	};
}
function Hd(e) {
	this.token(21, "("), this.node(e.left), this.tokenize(e.leftComparison), this.node(e.middle), e.right && (this.tokenize(e.rightComparison), this.node(e.right)), this.token(22, ")");
}
// ../node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/node/Function.js
var Ud = /* @__PURE__ */ s({
	generate: () => Jd,
	name: () => Wd,
	parse: () => qd,
	structure: () => Kd,
	walkContext: () => Gd
}), Wd = "Function", Gd = "function", Kd = {
	name: String,
	children: [[]]
};
function qd(e, t) {
	let n = this.tokenStart, r = this.consumeFunctionName(), i = r.toLowerCase(), a;
	return a = t.hasOwnProperty(i) ? t[i].call(this, t) : e.call(this, t), this.eof || this.eat(22), {
		type: "Function",
		loc: this.getLocation(n, this.tokenStart),
		name: r,
		children: a
	};
}
function Jd(e) {
	this.token(2, e.name + "("), this.children(e), this.token(22, ")");
}
// ../node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/node/GeneralEnclosed.js
var Yd = /* @__PURE__ */ s({
	generate: () => $d,
	name: () => Xd,
	parse: () => Qd,
	structure: () => Zd
}), Xd = "GeneralEnclosed", Zd = {
	kind: String,
	function: [String, null],
	children: [[]]
};
function Qd(e) {
	let t = this.tokenStart, n = null;
	this.tokenType === 2 ? n = this.consumeFunctionName() : this.eat(21);
	let r = this.parseWithFallback(() => {
		let e = this.tokenIndex, t = this.readSequence(this.scope.Value);
		return this.eof === !1 && this.isBalanceEdge(e) === !1 && this.error(), t;
	}, () => this.createSingleNodeList(this.Raw(null, !1)));
	return this.eof || this.eat(22), {
		type: "GeneralEnclosed",
		loc: this.getLocation(t, this.tokenStart),
		kind: e,
		function: n,
		children: r
	};
}
function $d(e) {
	e.function ? this.token(2, e.function + "(") : this.token(21, "("), this.children(e), this.token(22, ")");
}
// ../node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/node/Hash.js
var ef = /* @__PURE__ */ s({
	generate: () => af,
	name: () => tf,
	parse: () => rf,
	structure: () => nf,
	xxx: () => "XXX"
}), tf = "Hash", nf = { value: String };
function rf() {
	let e = this.tokenStart;
	return this.eat(4), {
		type: "Hash",
		loc: this.getLocation(e, this.tokenStart),
		value: this.substrToCursor(e + 1)
	};
}
function af(e) {
	this.token(4, "#" + e.value);
}
// ../node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/node/Identifier.js
var of = /* @__PURE__ */ s({
	generate: () => uf,
	name: () => sf,
	parse: () => lf,
	structure: () => cf
}), sf = "Identifier", cf = { name: String };
function lf() {
	return {
		type: "Identifier",
		loc: this.getLocation(this.tokenStart, this.tokenEnd),
		name: this.consume(1)
	};
}
function uf(e) {
	this.token(1, e.name);
}
// ../node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/node/IdSelector.js
var df = /* @__PURE__ */ s({
	generate: () => hf,
	name: () => ff,
	parse: () => mf,
	structure: () => pf
}), ff = "IdSelector", pf = { name: String };
function mf() {
	let e = this.tokenStart;
	return this.eat(4), {
		type: "IdSelector",
		loc: this.getLocation(e, this.tokenStart),
		name: this.substrToCursor(e + 1)
	};
}
function hf(e) {
	this.token(9, "#" + e.name);
}
// ../node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/node/Layer.js
var gf = /* @__PURE__ */ s({
	generate: () => xf,
	name: () => vf,
	parse: () => bf,
	structure: () => yf
}), _f = 46, vf = "Layer", yf = { name: String };
function bf() {
	let e = this.tokenStart, t = this.consume(1);
	for (; this.isDelim(_f);) this.eat(9), t += "." + this.consume(1);
	return {
		type: "Layer",
		loc: this.getLocation(e, this.tokenStart),
		name: t
	};
}
function xf(e) {
	this.tokenize(e.name);
}
// ../node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/node/LayerList.js
var Sf = /* @__PURE__ */ s({
	generate: () => Ef,
	name: () => Cf,
	parse: () => Tf,
	structure: () => wf
}), Cf = "LayerList", wf = { children: [["Layer"]] };
function Tf() {
	let e = this.createList();
	for (this.skipSC(); !this.eof && (e.push(this.Layer()), this.lookupTypeNonSC(0) === 18);) this.skipSC(), this.next(), this.skipSC();
	return {
		type: "LayerList",
		loc: this.getLocationFromList(e),
		children: e
	};
}
function Ef(e) {
	this.children(e, () => this.token(18, ","));
}
// ../node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/node/MediaQuery.js
var Df = /* @__PURE__ */ s({
	generate: () => jf,
	name: () => Of,
	parse: () => Af,
	structure: () => kf
}), Of = "MediaQuery", kf = {
	modifier: [String, null],
	mediaType: [String, null],
	condition: ["Condition", null]
};
function Af() {
	let e = this.tokenStart, t = null, n = null, r = null;
	if (this.skipSC(), this.tokenType === 1 && this.lookupTypeNonSC(1) !== 21) {
		let e = this.consume(1), i = e.toLowerCase();
		switch (i === "not" || i === "only" ? (this.skipSC(), t = i, n = this.consume(1)) : n = e, this.lookupTypeNonSC(0)) {
			case 1:
				this.skipSC(), this.eatIdent("and"), r = this.Condition("media");
				break;
			case 23:
			case 17:
			case 18:
			case 0: break;
			default: this.error("Identifier or parenthesis is expected");
		}
	} else switch (this.tokenType) {
		case 1:
		case 21:
		case 2:
			r = this.Condition("media");
			break;
		case 23:
		case 17:
		case 0: break;
		default: this.error("Identifier or parenthesis is expected");
	}
	return {
		type: "MediaQuery",
		loc: this.getLocation(e, this.tokenStart),
		modifier: t,
		mediaType: n,
		condition: r
	};
}
function jf(e) {
	e.mediaType ? (e.modifier && this.token(1, e.modifier), this.token(1, e.mediaType), e.condition && (this.token(1, "and"), this.node(e.condition))) : e.condition && this.node(e.condition);
}
// ../node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/node/MediaQueryList.js
var Mf = /* @__PURE__ */ s({
	generate: () => If,
	name: () => Nf,
	parse: () => Ff,
	structure: () => Pf
}), Nf = "MediaQueryList", Pf = { children: [["MediaQuery"]] };
function Ff() {
	let e = this.createList();
	for (this.skipSC(); !this.eof && (e.push(this.MediaQuery()), this.tokenType === 18);) this.next();
	return {
		type: "MediaQueryList",
		loc: this.getLocationFromList(e),
		children: e
	};
}
function If(e) {
	this.children(e, () => this.token(18, ","));
}
// ../node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/node/NestingSelector.js
var Lf = /* @__PURE__ */ s({
	generate: () => Hf,
	name: () => zf,
	parse: () => Vf,
	structure: () => Bf
}), Rf = 38, zf = "NestingSelector", Bf = {};
function Vf() {
	let e = this.tokenStart;
	return this.eatDelim(Rf), {
		type: "NestingSelector",
		loc: this.getLocation(e, this.tokenStart)
	};
}
function Hf() {
	this.token(9, "&");
}
// ../node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/node/Nth.js
var Uf = /* @__PURE__ */ s({
	generate: () => Kf,
	name: () => "Nth",
	parse: () => Gf,
	structure: () => Wf
}), Wf = {
	nth: ["AnPlusB", "Identifier"],
	selector: ["SelectorList", null]
};
function Gf() {
	this.skipSC();
	let e = this.tokenStart, t = e, n = null, r;
	return r = this.lookupValue(0, "odd") || this.lookupValue(0, "even") ? this.Identifier() : this.AnPlusB(), t = this.tokenStart, this.skipSC(), this.lookupValue(0, "of") && (this.next(), n = this.SelectorList(), t = this.tokenStart), {
		type: "Nth",
		loc: this.getLocation(e, t),
		nth: r,
		selector: n
	};
}
function Kf(e) {
	this.node(e.nth), e.selector !== null && (this.token(1, "of"), this.node(e.selector));
}
// ../node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/node/Number.js
var qf = /* @__PURE__ */ s({
	generate: () => Zf,
	name: () => Jf,
	parse: () => Xf,
	structure: () => Yf
}), Jf = "Number", Yf = { value: String };
function Xf() {
	return {
		type: "Number",
		loc: this.getLocation(this.tokenStart, this.tokenEnd),
		value: this.consume(10)
	};
}
function Zf(e) {
	this.token(10, e.value);
}
// ../node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/node/Operator.js
var Qf = /* @__PURE__ */ s({
	generate: () => np,
	name: () => $f,
	parse: () => tp,
	structure: () => ep
}), $f = "Operator", ep = { value: String };
function tp() {
	let e = this.tokenStart;
	return this.next(), {
		type: "Operator",
		loc: this.getLocation(e, this.tokenStart),
		value: this.substrToCursor(e)
	};
}
function np(e) {
	this.tokenize(e.value);
}
// ../node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/node/Parentheses.js
var rp = /* @__PURE__ */ s({
	generate: () => sp,
	name: () => ip,
	parse: () => op,
	structure: () => ap
}), ip = "Parentheses", ap = { children: [[]] };
function op(e, t) {
	let n = this.tokenStart, r = null;
	return this.eat(21), r = e.call(this, t), this.eof || this.eat(22), {
		type: "Parentheses",
		loc: this.getLocation(n, this.tokenStart),
		children: r
	};
}
function sp(e) {
	this.token(21, "("), this.children(e), this.token(22, ")");
}
// ../node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/node/Percentage.js
var cp = /* @__PURE__ */ s({
	generate: () => fp,
	name: () => lp,
	parse: () => dp,
	structure: () => up
}), lp = "Percentage", up = { value: String };
function dp() {
	return {
		type: "Percentage",
		loc: this.getLocation(this.tokenStart, this.tokenEnd),
		value: this.consumeNumber(11)
	};
}
function fp(e) {
	this.token(11, e.value + "%");
}
// ../node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/node/PseudoClassSelector.js
var pp = /* @__PURE__ */ s({
	generate: () => vp,
	name: () => mp,
	parse: () => _p,
	structure: () => gp,
	walkContext: () => hp
}), mp = "PseudoClassSelector", hp = "function", gp = {
	name: String,
	children: [["Raw"], null]
};
function _p() {
	let e = this.tokenStart, t = null, n, r;
	return this.eat(16), this.tokenType === 2 ? (n = this.consumeFunctionName(), r = n.toLowerCase(), this.lookupNonWSType(0) == 22 ? t = this.createList() : hasOwnProperty.call(this.pseudo, r) ? (this.skipSC(), t = this.pseudo[r].call(this), this.skipSC()) : (t = this.createList(), t.push(this.Raw(null, !1))), this.eat(22)) : n = this.consume(1), {
		type: "PseudoClassSelector",
		loc: this.getLocation(e, this.tokenStart),
		name: n,
		children: t
	};
}
function vp(e) {
	this.token(16, ":"), e.children === null ? this.token(1, e.name) : (this.token(2, e.name + "("), this.children(e), this.token(22, ")"));
}
// ../node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/node/PseudoElementSelector.js
var yp = /* @__PURE__ */ s({
	generate: () => wp,
	name: () => bp,
	parse: () => Cp,
	structure: () => Sp,
	walkContext: () => xp
}), bp = "PseudoElementSelector", xp = "function", Sp = {
	name: String,
	children: [["Raw"], null]
};
function Cp() {
	let e = this.tokenStart, t = null, n, r;
	return this.eat(16), this.eat(16), this.tokenType === 2 ? (n = this.consumeFunctionName(), r = n.toLowerCase(), this.lookupNonWSType(0) == 22 ? t = this.createList() : hasOwnProperty.call(this.pseudo, r) ? (this.skipSC(), t = this.pseudo[r].call(this), this.skipSC()) : (t = this.createList(), t.push(this.Raw(null, !1))), this.eat(22)) : n = this.consume(1), {
		type: "PseudoElementSelector",
		loc: this.getLocation(e, this.tokenStart),
		name: n,
		children: t
	};
}
function wp(e) {
	this.token(16, ":"), this.token(16, ":"), e.children === null ? this.token(1, e.name) : (this.token(2, e.name + "("), this.children(e), this.token(22, ")"));
}
// ../node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/node/Ratio.js
var Tp = /* @__PURE__ */ s({
	generate: () => jp,
	name: () => Op,
	parse: () => Ap,
	structure: () => kp
}), Ep = 47;
function Dp() {
	switch (this.skipSC(), this.tokenType) {
		case 10: return this.Number();
		case 2: return this.Function(this.readSequence, this.scope.Value);
		default: this.error("Number of function is expected");
	}
}
var Op = "Ratio", kp = {
	left: ["Number", "Function"],
	right: [
		"Number",
		"Function",
		null
	]
};
function Ap() {
	let e = this.tokenStart, t = Dp.call(this), n = null;
	return this.skipSC(), this.isDelim(Ep) && (this.eatDelim(Ep), n = Dp.call(this)), {
		type: "Ratio",
		loc: this.getLocation(e, this.tokenStart),
		left: t,
		right: n
	};
}
function jp(e) {
	this.node(e.left), this.token(9, "/"), e.right ? this.node(e.right) : this.node(10, 1);
}
// ../node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/node/Raw.js
var Mp = /* @__PURE__ */ s({
	generate: () => Ip,
	name: () => "Raw",
	parse: () => Fp,
	structure: () => Pp
});
function Np() {
	return this.tokenIndex > 0 && this.lookupType(-1) === 13 ? this.tokenIndex > 1 ? this.getTokenStart(this.tokenIndex - 1) : this.firstCharOffset : this.tokenStart;
}
var Pp = { value: String };
function Fp(e, t) {
	let n = this.getTokenStart(this.tokenIndex), r;
	return this.skipUntilBalanced(this.tokenIndex, e || this.consumeUntilBalanceEnd), r = t && this.tokenStart > n ? Np.call(this) : this.tokenStart, {
		type: "Raw",
		loc: this.getLocation(n, r),
		value: this.substring(n, r)
	};
}
function Ip(e) {
	this.tokenize(e.value);
}
// ../node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/node/Rule.js
var Lp = /* @__PURE__ */ s({
	generate: () => Wp,
	name: () => Bp,
	parse: () => Up,
	structure: () => Hp,
	walkContext: () => Vp
});
function Rp() {
	return this.Raw(this.consumeUntilLeftCurlyBracket, !0);
}
function zp() {
	let e = this.SelectorList();
	return e.type !== "Raw" && this.eof === !1 && this.tokenType !== 23 && this.error(), e;
}
var Bp = "Rule", Vp = "rule", Hp = {
	prelude: ["SelectorList", "Raw"],
	block: ["Block"]
};
function Up() {
	let e = this.tokenIndex, t = this.tokenStart, n, r;
	return n = this.parseRulePrelude ? this.parseWithFallback(zp, Rp) : Rp.call(this, e), r = this.Block(!0), {
		type: "Rule",
		loc: this.getLocation(t, this.tokenStart),
		prelude: n,
		block: r
	};
}
function Wp(e) {
	this.node(e.prelude), this.node(e.block);
}
// ../node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/node/Scope.js
var Gp = /* @__PURE__ */ s({
	generate: () => Yp,
	name: () => Kp,
	parse: () => Jp,
	structure: () => qp
}), Kp = "Scope", qp = {
	root: [
		"SelectorList",
		"Raw",
		null
	],
	limit: [
		"SelectorList",
		"Raw",
		null
	]
};
function Jp() {
	let e = null, t = null;
	this.skipSC();
	let n = this.tokenStart;
	return this.tokenType === 21 && (this.next(), this.skipSC(), e = this.parseWithFallback(this.SelectorList, () => this.Raw(!1, !0)), this.skipSC(), this.eat(22)), this.lookupNonWSType(0) === 1 && (this.skipSC(), this.eatIdent("to"), this.skipSC(), this.eat(21), this.skipSC(), t = this.parseWithFallback(this.SelectorList, () => this.Raw(!1, !0)), this.skipSC(), this.eat(22)), {
		type: "Scope",
		loc: this.getLocation(n, this.tokenStart),
		root: e,
		limit: t
	};
}
function Yp(e) {
	e.root && (this.token(21, "("), this.node(e.root), this.token(22, ")")), e.limit && (this.token(1, "to"), this.token(21, "("), this.node(e.limit), this.token(22, ")"));
}
// ../node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/node/Selector.js
var Xp = /* @__PURE__ */ s({
	generate: () => em,
	name: () => Zp,
	parse: () => $p,
	structure: () => Qp
}), Zp = "Selector", Qp = { children: [[
	"TypeSelector",
	"IdSelector",
	"ClassSelector",
	"AttributeSelector",
	"PseudoClassSelector",
	"PseudoElementSelector",
	"Combinator"
]] };
function $p() {
	let e = this.readSequence(this.scope.Selector);
	return this.getFirstListNode(e) === null && this.error("Selector is expected"), {
		type: "Selector",
		loc: this.getLocationFromList(e),
		children: e
	};
}
function em(e) {
	this.children(e);
}
// ../node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/node/SelectorList.js
var tm = /* @__PURE__ */ s({
	generate: () => om,
	name: () => nm,
	parse: () => am,
	structure: () => im,
	walkContext: () => rm
}), nm = "SelectorList", rm = "selector", im = { children: [["Selector", "Raw"]] };
function am() {
	let e = this.createList();
	for (; !this.eof && (e.push(this.Selector()), this.tokenType === 18);) this.next();
	return {
		type: "SelectorList",
		loc: this.getLocationFromList(e),
		children: e
	};
}
function om(e) {
	this.children(e, () => this.token(18, ","));
}
// ../node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/utils/string.js
var sm = 92, cm = 34, lm = 39;
function um(e) {
	let t = e.length, n = e.charCodeAt(0), r = +(n === cm || n === lm), i = r === 1 && t > 1 && e.charCodeAt(t - 1) === n ? t - 2 : t - 1, a = "";
	for (let n = r; n <= i; n++) {
		let r = e.charCodeAt(n);
		if (r === sm) {
			if (n === i) {
				n !== t - 1 && (a = e.substr(n + 1));
				break;
			}
			if (r = e.charCodeAt(++n), R(sm, r)) {
				let t = n - 1, r = ui(e, t);
				n = r - 1, a += mi(e.substring(t + 1, r));
			} else r === 13 && e.charCodeAt(n + 1) === 10 && n++;
		} else a += e[n];
	}
	return a;
}
function dm(e, t) {
	let n = t ? "'" : "\"", r = t ? lm : cm, i = "", a = !1;
	for (let t = 0; t < e.length; t++) {
		let n = e.charCodeAt(t);
		n === 0 ? i += "�" : n <= 31 || n === 127 ? (i += "\\" + n.toString(16), a = !0) : n === r || n === sm ? (i += "\\" + e.charAt(t), a = !1) : (a && (Hr(n) || Zr(n)) && (i += " "), i += e.charAt(t), a = !1);
	}
	return n + i + n;
}
// ../node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/node/String.js
var fm = /* @__PURE__ */ s({
	generate: () => gm,
	name: () => pm,
	parse: () => hm,
	structure: () => mm
}), pm = "String", mm = { value: String };
function hm() {
	return {
		type: "String",
		loc: this.getLocation(this.tokenStart, this.tokenEnd),
		value: um(this.consume(5))
	};
}
function gm(e) {
	this.token(5, dm(e.value));
}
// ../node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/node/StyleSheet.js
var _m = /* @__PURE__ */ s({
	generate: () => wm,
	name: () => bm,
	parse: () => Cm,
	structure: () => Sm,
	walkContext: () => xm
}), vm = 33;
function ym() {
	return this.Raw(null, !1);
}
var bm = "StyleSheet", xm = "stylesheet", Sm = { children: [[
	"Comment",
	"CDO",
	"CDC",
	"Atrule",
	"Rule",
	"Raw"
]] };
function Cm() {
	let e = this.tokenStart, t = this.createList(), n;
	scan: for (; !this.eof;) {
		switch (this.tokenType) {
			case 13:
				this.next();
				continue;
			case 25:
				if (this.charCodeAt(this.tokenStart + 2) !== vm) {
					this.next();
					continue;
				}
				n = this.Comment();
				break;
			case 14:
				n = this.CDO();
				break;
			case 15:
				n = this.CDC();
				break;
			case 3:
				n = this.parseWithFallback(this.Atrule, ym);
				break;
			default: n = this.parseWithFallback(this.Rule, ym);
		}
		t.push(n);
	}
	return {
		type: "StyleSheet",
		loc: this.getLocation(e, this.tokenStart),
		children: t
	};
}
function wm(e) {
	this.children(e);
}
// ../node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/node/SupportsDeclaration.js
var Tm = /* @__PURE__ */ s({
	generate: () => km,
	name: () => Em,
	parse: () => Om,
	structure: () => Dm
}), Em = "SupportsDeclaration", Dm = { declaration: "Declaration" };
function Om() {
	let e = this.tokenStart;
	this.eat(21), this.skipSC();
	let t = this.Declaration();
	return this.eof || this.eat(22), {
		type: "SupportsDeclaration",
		loc: this.getLocation(e, this.tokenStart),
		declaration: t
	};
}
function km(e) {
	this.token(21, "("), this.node(e.declaration), this.token(22, ")");
}
// ../node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/node/TypeSelector.js
var Am = /* @__PURE__ */ s({
	generate: () => Lm,
	name: () => Pm,
	parse: () => Im,
	structure: () => Fm
}), jm = 42, Mm = 124;
function Nm() {
	this.tokenType !== 1 && this.isDelim(jm) === !1 && this.error("Identifier or asterisk is expected"), this.next();
}
var Pm = "TypeSelector", Fm = { name: String };
function Im() {
	let e = this.tokenStart;
	return this.isDelim(Mm) ? (this.next(), Nm.call(this)) : (Nm.call(this), this.isDelim(Mm) && (this.next(), Nm.call(this))), {
		type: "TypeSelector",
		loc: this.getLocation(e, this.tokenStart),
		name: this.substrToCursor(e)
	};
}
function Lm(e) {
	this.tokenize(e.name);
}
// ../node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/node/UnicodeRange.js
var Rm = /* @__PURE__ */ s({
	generate: () => Ym,
	name: () => Km,
	parse: () => Jm,
	structure: () => qm
}), zm = 43, Bm = 45, Vm = 63;
function Hm(e, t) {
	let n = 0;
	for (let r = this.tokenStart + e; r < this.tokenEnd; r++) {
		let i = this.charCodeAt(r);
		if (i === Bm && t && n !== 0) return Hm.call(this, e + n + 1, !1), -1;
		Hr(i) || this.error(t && n !== 0 ? "Hyphen minus" + (n < 6 ? " or hex digit" : "") + " is expected" : n < 6 ? "Hex digit is expected" : "Unexpected input", r), ++n > 6 && this.error("Too many hex digits", r);
	}
	return this.next(), n;
}
function Um(e) {
	let t = 0;
	for (; this.isDelim(Vm);) ++t > e && this.error("Too many question marks"), this.next();
}
function Wm(e) {
	this.charCodeAt(this.tokenStart) !== e && this.error((e === zm ? "Plus sign" : "Hyphen minus") + " is expected");
}
function Gm() {
	let e = 0;
	switch (this.tokenType) {
		case 10:
			if (e = Hm.call(this, 1, !0), this.isDelim(Vm)) {
				Um.call(this, 6 - e);
				break;
			}
			if (this.tokenType === 12 || this.tokenType === 10) {
				Wm.call(this, Bm), Hm.call(this, 1, !1);
				break;
			}
			break;
		case 12:
			e = Hm.call(this, 1, !0), e > 0 && Um.call(this, 6 - e);
			break;
		default:
			if (this.eatDelim(zm), this.tokenType === 1) {
				e = Hm.call(this, 0, !0), e > 0 && Um.call(this, 6 - e);
				break;
			}
			if (this.isDelim(Vm)) {
				this.next(), Um.call(this, 5);
				break;
			}
			this.error("Hex digit or question mark is expected");
	}
}
var Km = "UnicodeRange", qm = { value: String };
function Jm() {
	let e = this.tokenStart;
	return this.eatIdent("u"), Gm.call(this), {
		type: "UnicodeRange",
		loc: this.getLocation(e, this.tokenStart),
		value: this.substrToCursor(e)
	};
}
function Ym(e) {
	this.tokenize(e.value);
}
// ../node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/utils/url.js
var Xm = 32, Zm = 92, Qm = 34, $m = 39, eh = 40, th = 41;
function nh(e) {
	let t = e.length, n = 4, r = e.charCodeAt(t - 1) === th ? t - 2 : t - 1, i = "";
	for (; n < r && Zr(e.charCodeAt(n));) n++;
	for (; n < r && Zr(e.charCodeAt(r));) r--;
	for (let a = n; a <= r; a++) {
		let n = e.charCodeAt(a);
		if (n === Zm) {
			if (a === r) {
				a !== t - 1 && (i = e.substr(a + 1));
				break;
			}
			if (n = e.charCodeAt(++a), R(Zm, n)) {
				let t = a - 1, n = ui(e, t);
				a = n - 1, i += mi(e.substring(t + 1, n));
			} else n === 13 && e.charCodeAt(a + 1) === 10 && a++;
		} else i += e[a];
	}
	return i;
}
function rh(e) {
	let t = "", n = !1;
	for (let r = 0; r < e.length; r++) {
		let i = e.charCodeAt(r);
		i === 0 ? t += "�" : i <= 31 || i === 127 ? (t += "\\" + i.toString(16), n = !0) : i === Xm || i === Zm || i === Qm || i === $m || i === eh || i === th ? (t += "\\" + e.charAt(r), n = !1) : (n && Hr(i) && (t += " "), t += e.charAt(r), n = !1);
	}
	return "url(" + t + ")";
}
// ../node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/node/Url.js
var ih = /* @__PURE__ */ s({
	generate: () => sh,
	name: () => "Url",
	parse: () => oh,
	structure: () => ah
}), ah = { value: String };
function oh() {
	let e = this.tokenStart, t;
	switch (this.tokenType) {
		case 7:
			t = nh(this.consume(7));
			break;
		case 2:
			this.cmpStr(this.tokenStart, this.tokenEnd, "url(") || this.error("Function name must be `url`"), this.eat(2), this.skipSC(), t = um(this.consume(5)), this.skipSC(), this.eof || this.eat(22);
			break;
		default: this.error("Url or Function is expected");
	}
	return {
		type: "Url",
		loc: this.getLocation(e, this.tokenStart),
		value: t
	};
}
function sh(e) {
	this.token(7, rh(e.value));
}
// ../node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/node/Value.js
var ch = /* @__PURE__ */ s({
	generate: () => fh,
	name: () => lh,
	parse: () => dh,
	structure: () => uh
}), lh = "Value", uh = { children: [[]] };
function dh() {
	let e = this.tokenStart, t = this.readSequence(this.scope.Value);
	return {
		type: "Value",
		loc: this.getLocation(e, this.tokenStart),
		children: t
	};
}
function fh(e) {
	this.children(e);
}
// ../node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/node/WhiteSpace.js
var ph = /* @__PURE__ */ s({
	generate: () => vh,
	name: () => hh,
	parse: () => _h,
	structure: () => gh
}), mh = Object.freeze({
	type: "WhiteSpace",
	loc: null,
	value: " "
}), hh = "WhiteSpace", gh = { value: String };
function _h() {
	return this.eat(13), mh;
}
function vh(e) {
	this.token(13, e.value);
}
// ../node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/node/index.js
var yh = /* @__PURE__ */ s({
	AnPlusB: () => al,
	Atrule: () => _l,
	AtrulePrelude: () => Tl,
	AttributeSelector: () => jl,
	Block: () => Wl,
	Brackets: () => tu,
	CDC: () => ou,
	CDO: () => uu,
	ClassSelector: () => mu,
	Combinator: () => bu,
	Comment: () => ku,
	Condition: () => Iu,
	Declaration: () => Wu,
	DeclarationList: () => cd,
	Dimension: () => hd,
	Feature: () => bd,
	FeatureFunction: () => Ed,
	FeatureRange: () => Md,
	Function: () => Ud,
	GeneralEnclosed: () => Yd,
	Hash: () => ef,
	IdSelector: () => df,
	Identifier: () => of,
	Layer: () => gf,
	LayerList: () => Sf,
	MediaQuery: () => Df,
	MediaQueryList: () => Mf,
	NestingSelector: () => Lf,
	Nth: () => Uf,
	Number: () => qf,
	Operator: () => Qf,
	Parentheses: () => rp,
	Percentage: () => cp,
	PseudoClassSelector: () => pp,
	PseudoElementSelector: () => yp,
	Ratio: () => Tp,
	Raw: () => Mp,
	Rule: () => Lp,
	Scope: () => Gp,
	Selector: () => Xp,
	SelectorList: () => tm,
	String: () => fm,
	StyleSheet: () => _m,
	SupportsDeclaration: () => Tm,
	TypeSelector: () => Am,
	UnicodeRange: () => Rm,
	Url: () => ih,
	Value: () => ch,
	WhiteSpace: () => ph
}), bh = {
	generic: !0,
	cssWideKeywords: qa,
	...il,
	node: yh
}, xh = 35, Sh = 42, Ch = 43, wh = 45, Th = 47, Eh = 117;
function Dh(e) {
	switch (this.tokenType) {
		case 4: return this.Hash();
		case 18: return this.Operator();
		case 21: return this.Parentheses(this.readSequence, e.recognizer);
		case 19: return this.Brackets(this.readSequence, e.recognizer);
		case 5: return this.String();
		case 12: return this.Dimension();
		case 11: return this.Percentage();
		case 10: return this.Number();
		case 2: return this.cmpStr(this.tokenStart, this.tokenEnd, "url(") ? this.Url() : this.Function(this.readSequence, e.recognizer);
		case 7: return this.Url();
		case 1: return this.cmpChar(this.tokenStart, Eh) && this.cmpChar(this.tokenStart + 1, Ch) ? this.UnicodeRange() : this.Identifier();
		case 9: {
			let e = this.charCodeAt(this.tokenStart);
			if (e === Th || e === Sh || e === Ch || e === wh) return this.Operator();
			e === xh && this.error("Hex or identifier is expected", this.tokenStart + 1);
			break;
		}
	}
}
// ../node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/scope/atrulePrelude.js
var Oh = { getNode: Dh }, kh = 35, Ah = 38, jh = 42, Mh = 43, Nh = 47, Ph = 46, Fh = 62, Ih = 124, Lh = 126;
function Rh(e, t) {
	t.last !== null && t.last.type !== "Combinator" && e !== null && e.type !== "Combinator" && t.push({
		type: "Combinator",
		loc: null,
		name: " "
	});
}
function zh() {
	switch (this.tokenType) {
		case 19: return this.AttributeSelector();
		case 4: return this.IdSelector();
		case 16: return this.lookupType(1) === 16 ? this.PseudoElementSelector() : this.PseudoClassSelector();
		case 1: return this.TypeSelector();
		case 10:
		case 11: return this.Percentage();
		case 12:
			this.charCodeAt(this.tokenStart) === Ph && this.error("Identifier is expected", this.tokenStart + 1);
			break;
		case 9: switch (this.charCodeAt(this.tokenStart)) {
			case Mh:
			case Fh:
			case Lh:
			case Nh: return this.Combinator();
			case Ph: return this.ClassSelector();
			case jh:
			case Ih: return this.TypeSelector();
			case kh: return this.IdSelector();
			case Ah: return this.NestingSelector();
		}
	}
}
var Bh = {
	onWhiteSpace: Rh,
	getNode: zh
};
// ../node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/function/expression.js
function Vh() {
	return this.createSingleNodeList(this.Raw(null, !1));
}
// ../node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/function/var.js
function Hh() {
	let e = this.createList();
	if (this.skipSC(), e.push(this.Identifier()), this.skipSC(), this.tokenType === 18) {
		e.push(this.Operator());
		let t = this.tokenIndex, n = this.parseCustomProperty ? this.Value(null) : this.Raw(this.consumeUntilExclamationMarkOrSemicolon, !1);
		if (n.type === "Value" && n.children.isEmpty) {
			for (let e = t - this.tokenIndex; e <= 0; e++) if (this.lookupType(e) === 13) {
				n.children.appendData({
					type: "WhiteSpace",
					loc: null,
					value: " "
				});
				break;
			}
		}
		e.push(n);
	}
	return e;
}
// ../node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/scope/value.js
function Uh(e) {
	return e !== null && e.type === "Operator" && (e.value[e.value.length - 1] === "-" || e.value[e.value.length - 1] === "+");
}
var Wh = {
	getNode: Dh,
	onWhiteSpace(e, t) {
		Uh(e) && (e.value = " " + e.value), Uh(t.last) && (t.last.value += " ");
	},
	expression: Vh,
	var: Hh
}, Gh = /* @__PURE__ */ s({
	AtrulePrelude: () => Oh,
	Selector: () => Bh,
	Value: () => Wh
}), Kh = /* @__PURE__ */ new Set([
	"none",
	"and",
	"not",
	"or"
]), qh = { parse: {
	prelude() {
		let e = this.createList();
		if (this.tokenType === 1) {
			let t = this.substring(this.tokenStart, this.tokenEnd);
			Kh.has(t.toLowerCase()) || e.push(this.Identifier());
		}
		return e.push(this.Condition("container")), e;
	},
	block(e = !1) {
		return this.Block(e);
	}
} }, Jh = { parse: {
	prelude: null,
	block() {
		return this.Block(!0);
	}
} };
// ../node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/atrule/import.js
function Yh(e, t) {
	return this.parseWithFallback(() => {
		try {
			return e.call(this);
		} finally {
			this.skipSC(), this.lookupNonWSType(0) !== 22 && this.error();
		}
	}, t || (() => this.Raw(null, !0)));
}
var Xh = {
	layer() {
		this.skipSC();
		let e = this.createList(), t = Yh.call(this, this.Layer);
		return (t.type !== "Raw" || t.value !== "") && e.push(t), e;
	},
	supports() {
		this.skipSC();
		let e = this.createList(), t = Yh.call(this, this.Declaration, () => Yh.call(this, () => this.Condition("supports")));
		return (t.type !== "Raw" || t.value !== "") && e.push(t), e;
	}
}, Zh = {
	container: qh,
	"font-face": Jh,
	import: { parse: {
		prelude() {
			let e = this.createList();
			switch (this.tokenType) {
				case 5:
					e.push(this.String());
					break;
				case 7:
				case 2:
					e.push(this.Url());
					break;
				default: this.error("String or url() is expected");
			}
			return this.skipSC(), this.tokenType === 1 && this.cmpStr(this.tokenStart, this.tokenEnd, "layer") ? e.push(this.Identifier()) : this.tokenType === 2 && this.cmpStr(this.tokenStart, this.tokenEnd, "layer(") && e.push(this.Function(null, Xh)), this.skipSC(), this.tokenType === 2 && this.cmpStr(this.tokenStart, this.tokenEnd, "supports(") && e.push(this.Function(null, Xh)), (this.lookupNonWSType(0) === 1 || this.lookupNonWSType(0) === 21) && e.push(this.MediaQueryList()), e;
		},
		block: null
	} },
	layer: { parse: {
		prelude() {
			return this.createSingleNodeList(this.LayerList());
		},
		block() {
			return this.Block(!1);
		}
	} },
	media: { parse: {
		prelude() {
			return this.createSingleNodeList(this.MediaQueryList());
		},
		block(e = !1) {
			return this.Block(e);
		}
	} },
	nest: { parse: {
		prelude() {
			return this.createSingleNodeList(this.SelectorList());
		},
		block() {
			return this.Block(!0);
		}
	} },
	page: { parse: {
		prelude() {
			return this.createSingleNodeList(this.SelectorList());
		},
		block() {
			return this.Block(!0);
		}
	} },
	scope: { parse: {
		prelude() {
			return this.createSingleNodeList(this.Scope());
		},
		block(e = !1) {
			return this.Block(e);
		}
	} },
	"starting-style": { parse: {
		prelude: null,
		block(e = !1) {
			return this.Block(e);
		}
	} },
	supports: { parse: {
		prelude() {
			return this.createSingleNodeList(this.Condition("supports"));
		},
		block(e = !1) {
			return this.Block(e);
		}
	} }
};
// ../node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/pseudo/lang.js
function Qh() {
	let e = this.createList();
	this.skipSC();
	loop: for (; !this.eof;) {
		switch (this.tokenType) {
			case 1:
				e.push(this.Identifier());
				break;
			case 5:
				e.push(this.String());
				break;
			case 18:
				e.push(this.Operator());
				break;
			case 22: break loop;
			default: this.error("Identifier, string or comma is expected");
		}
		this.skipSC();
	}
	return e;
}
// ../node_modules/.pnpm/css-tree@3.2.1/node_modules/css-tree/lib/syntax/pseudo/index.js
var $h = { parse() {
	return this.createSingleNodeList(this.SelectorList());
} }, eg = { parse() {
	return this.createSingleNodeList(this.Selector());
} }, tg = { parse() {
	return this.createSingleNodeList(this.Identifier());
} }, ng = { parse: Qh }, rg = { parse() {
	return this.createSingleNodeList(this.Nth());
} }, ig = {
	parseContext: {
		default: "StyleSheet",
		stylesheet: "StyleSheet",
		atrule: "Atrule",
		atrulePrelude(e) {
			return this.AtrulePrelude(e.atrule ? String(e.atrule) : null);
		},
		mediaQueryList: "MediaQueryList",
		mediaQuery: "MediaQuery",
		condition(e) {
			return this.Condition(e.kind);
		},
		rule: "Rule",
		selectorList: "SelectorList",
		selector: "Selector",
		block() {
			return this.Block(!0);
		},
		declarationList: "DeclarationList",
		declaration: "Declaration",
		value: "Value"
	},
	features: {
		supports: { selector() {
			return this.Selector();
		} },
		container: { style() {
			return this.Declaration();
		} }
	},
	scope: Gh,
	atrule: Zh,
	pseudo: {
		dir: tg,
		has: $h,
		lang: ng,
		matches: $h,
		is: $h,
		"-moz-any": $h,
		"-webkit-any": $h,
		where: $h,
		not: $h,
		"nth-child": rg,
		"nth-last-child": rg,
		"nth-last-of-type": rg,
		"nth-of-type": rg,
		slotted: eg,
		host: eg,
		"host-context": eg
	},
	node: /* @__PURE__ */ s({
		AnPlusB: () => hl,
		Atrule: () => Cl,
		AtrulePrelude: () => kl,
		AttributeSelector: () => Hl,
		Block: () => $l,
		Brackets: () => iu,
		CDC: () => cu,
		CDO: () => fu,
		ClassSelector: () => vu,
		Combinator: () => Du,
		Comment: () => Pu,
		Condition: () => Hu,
		Declaration: () => id,
		DeclarationList: () => pd,
		Dimension: () => vd,
		Feature: () => wd,
		FeatureFunction: () => Ad,
		FeatureRange: () => Vd,
		Function: () => qd,
		GeneralEnclosed: () => Qd,
		Hash: () => rf,
		IdSelector: () => mf,
		Identifier: () => lf,
		Layer: () => bf,
		LayerList: () => Tf,
		MediaQuery: () => Af,
		MediaQueryList: () => Ff,
		NestingSelector: () => Vf,
		Nth: () => Gf,
		Number: () => Xf,
		Operator: () => tp,
		Parentheses: () => op,
		Percentage: () => dp,
		PseudoClassSelector: () => _p,
		PseudoElementSelector: () => Cp,
		Ratio: () => Ap,
		Raw: () => Fp,
		Rule: () => Up,
		Scope: () => Jp,
		Selector: () => $p,
		SelectorList: () => am,
		String: () => hm,
		StyleSheet: () => Cm,
		SupportsDeclaration: () => Om,
		TypeSelector: () => Im,
		UnicodeRange: () => Jm,
		Url: () => oh,
		Value: () => dh,
		WhiteSpace: () => _h
	})
}, ag = { node: yh }, { tokenize: og, parse: sg, generate: cg, lexer: lg, createLexer: ug, walk: dg, find: fg, findLast: pg, findAll: mg, toPlainObject: hg, fromPlainObject: gg, fork: _g } = rl({
	...bh,
	...ig,
	...ag
}), vg = { color: "https://developer.mozilla.org/en-US/docs/Web/CSS/color_value" };
function yg(e) {
	return vg[e] ?? `https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/${e}`;
}
function bg(e, t) {
	return e.replace(/<([a-z][\w-]*)>/gu, (e, n) => t(n, yg(n)));
}
var xg = "-cssdoc-syntax-probe", Sg = u.as(`^${ge}$`, "iu"), Cg = u.as(`\\b${he}`, "iu"), wg = /* @__PURE__ */ new Map();
function Tg(e) {
	let t = wg.get(e);
	if (t !== void 0) return t;
	let n = null;
	try {
		n = _g({ properties: { [xg]: e } }).lexer;
	} catch {
		n = null;
	}
	return wg.set(e, n), n;
}
function Eg(e, t) {
	let n = e.trim(), r = t.trim();
	if (!n || n === "*" || !r || Sg.test(r) || Cg.test(r)) return {
		ok: !0,
		skipped: !0
	};
	let i = Tg(n);
	return i ? {
		ok: i.matchProperty(xg, r).error === null,
		skipped: !1
	} : {
		ok: !0,
		skipped: !0
	};
}
var Dg = {
	"missing-summary": "off",
	"undocumented-modifier": "warn",
	"deprecated-requires-canonical": "warn",
	"alias-requires-canonical": "warn",
	"name-not-in-css": "warn",
	"unknown-modifier": "warn",
	"deprecated-modifier": "warn",
	"disallowed-element": "warn",
	"unknown-state": "warn",
	"unknown-part": "warn",
	"undocumented-part": "warn",
	"undocumented-css-part": "warn",
	"component-name-case": "warn",
	"part-name-case": "warn",
	"duplicate-record-id": "error",
	"duplicate-record-id-cross-kind": "warn",
	"structure-unknown-selector": "warn",
	"structure-unknown-record": "warn",
	"structure-ambiguous-record": "warn",
	"invalid-default-value": "warn",
	"invalid-property-value": "warn",
	"invalid-fallback-value": "warn",
	"unknown-custom-property": "off",
	"unknown-annotation-ref": "warn",
	"readonly-redefinition": "warn",
	"sealed-reset-value": "warn",
	"member-of-unknown-component": "warn",
	"private-member-orphaned": "warn",
	"members-unknown-component": "warn",
	"affects-unknown-component": "warn",
	"conflicting-global-modifier": "warn",
	"cssdoc-directive": "warn"
}, Og = {
	values: { allowInherit: !1 },
	sealed: { mode: "strict" }
};
function kg(e) {
	return {
		values: { allowInherit: e?.values?.allowInherit ?? Og.values.allowInherit },
		sealed: { mode: e?.sealed?.mode ?? Og.sealed.mode }
	};
}
function Ag(e) {
	let t = { ...Dg };
	if (!e) return t;
	for (let [n, r] of Object.entries(e)) r !== void 0 && (t[n] = typeof r == "boolean" ? r ? Dg[n] : "off" : r);
	return t;
}
var jg = [
	"summary",
	"deprecated",
	"remarks",
	"accessibility",
	"modifiers",
	"parts",
	"shadowParts",
	"pseudoElements",
	"states",
	"customProperties",
	"functions",
	"slots",
	"animations",
	"layers",
	"conditions",
	"see",
	"todos",
	"structure",
	"examples"
], Mg = {
	pascalCase: /^[A-Z][A-Za-z0-9]*$/u,
	camelCase: /^[a-z][A-Za-z0-9]*$/u,
	lowercase: /^[a-z][a-z0-9-]*$/u
};
function Ng(e) {
	if (e) {
		if (e in Mg) return Mg[e];
		try {
			return u.as(e, "u");
		} catch {
			return;
		}
	}
}
function Pg(e) {
	return {
		component: Ng(e?.component),
		part: Ng(e?.part)
	};
}
var Fg = (e) => {
	let t = bg(e, (e, t) => `[\`<${e}>\`](${t})`);
	return t === e ? `\`${e}\`` : t;
}, Q = (e) => e.startsWith(j) ? e.slice(1) : e, $ = (e) => ({
	...e,
	severity: "warning"
}), Ig = (e, t) => {
	if (!e) return;
	let n = Math.max(1, e.start.column), r = " ".repeat(n - 1), i = {
		line: e.end.line,
		column: 1
	};
	return { edits: [{
		span: {
			start: i,
			end: i
		},
		text: `${r} * ${t}\n`
	}] };
}, Lg = /^[a-z][a-z0-9._-]*-[a-z0-9._-]+$/u, Rg = (e) => e.split(D).map(b).join(`${T}*`), zg = _(Ne), Bg = _(we), Vg = (e, t) => {
	if (!t.startsWith(j)) return e.includes(t);
	let n = Q(t), r = n.includes(D), i = n.split(D)[0];
	if (u.as(`${A}${Rg(n)}(?!${T})`, "u").exec(e) !== null) return !0;
	let a = u.as(`^${Rg(n)}$`, "u");
	for (let t of e.matchAll(zg)) {
		let e = t[1], o = t[2] ?? t[3] ?? t[4] ?? "";
		if (o && e !== "^") {
			if (e === "*") {
				if (r ? i.includes(o) || o.includes(i) : n.includes(o)) return !0;
			} else if (e === "$") {
				if (r ? o.endsWith(i) || i.endsWith(o) : n.endsWith(o)) return !0;
			} else if (a.test(o)) return !0;
		}
	}
	return !1;
}, Hg = (e, t) => e.includes(D) ? u.as(`^${e.split(D).map(b).join(".*")}$`, "u").test(t) : e === t, Ug = u.as(`^${ut}$`, "u"), Wg = (e) => {
	if (!e.startsWith("@")) return;
	let t = e.slice(1).trim();
	if (!t) return;
	let n = u.as(`^${Oe}$`, "u"), r = t.match(n);
	if (r) return {
		kind: r[1] === "name" || r[1] === "rule" ? "component" : r[1],
		name: r[2],
		profile: r[3],
		private: !!r[4]
	};
	let i = t.match(/^(component|name|utility|rule|declaration|layout)\s+([\w-]+(?:\.[\w-]+)*)\s+\(\s*(--[\w-]+)\s*\)(?:\s+(private))?$/u);
	if (i) return {
		kind: i[1] === "name" || i[1] === "rule" ? "component" : i[1],
		name: i[2],
		profile: i[3],
		private: !!i[4]
	};
	let a = t.match(/^([\w-]+(?:\.[\w-]+)*)\s+\(\s*(--[\w-]+)\s*\)(?:\s+(private))?$/u);
	if (a) return Ug.test(a[1]) ? void 0 : {
		name: a[1],
		profile: a[2],
		private: !!a[3]
	};
	let o = u.as(`^${ke}$`, "u"), s = t.match(o);
	if (s && !Ug.test(s[1])) return {
		name: s[1],
		profile: s[2],
		private: !!s[3]
	};
}, Gg = (e, t, n) => e.some((e) => {
	if ([...e.selector.matchAll(Bg)].some((e) => e[1] === t) || e.colocated && e.colocated.replace(/^[.#]/u, "") === t) return !0;
	let r = Wg(e.selector);
	return r && r.name === n || (e.variants ?? []).some((e) => Gg(e.nodes, t, n)) ? !0 : Gg(e.children, t, n);
}), Kg = (e, t = 0) => e.flatMap((e) => {
	let n = "  ".repeat(t);
	if (e.variants !== void 0) return e.variants.flatMap((e) => [
		`${n}@variant${e.name ? ` ${e.name}` : ""} {`,
		...Kg(e.nodes, t + 1),
		`${n}}`
	]);
	let r = e.description ? ` /* ${e.description} */` : "", i = e.colocated ? `:is(${e.colocated})` : "", a = `${e.selector}${i}`;
	return e.children.length ? [
		`${n}${a} {${r}`,
		...Kg(e.children, t + 1),
		`${n}}`
	] : [`${n}${a}${r}`];
}), qg = {
	model(e, t, n = [], r = e, i) {
		let a = kg(i), o = (e) => (a.sealed.mode === "compat" ? ["unset", "initial"] : [
			"unset",
			"initial",
			"revert",
			"revert-layer",
			...a.values.allowInherit ? [] : ["inherit"]
		]).find((t) => u.as(`\\b${t}\\b`, "u").test(e)), s = [], c = /* @__PURE__ */ new Map(), l = /* @__PURE__ */ new Map();
		for (let t of e.records) {
			let e = `${t.entry.kind}:${t.entry.name}`;
			c.set(e, (c.get(e) ?? 0) + 1);
			let n = l.get(t.entry.name) ?? /* @__PURE__ */ new Set();
			n.add(t.entry.kind), l.set(t.entry.name, n);
		}
		let d = /* @__PURE__ */ new Map();
		for (let e of r.records) {
			let t = d.get(e.entry.name) ?? /* @__PURE__ */ new Set();
			t.add(e.entry.kind), d.set(e.entry.name, t);
		}
		let f = /* @__PURE__ */ new Map();
		for (let e of r.records) {
			let t = f.get(e.entry.className) ?? /* @__PURE__ */ new Set();
			t.add(e.entry.kind), f.set(e.entry.className, t);
		}
		let p = new Set(r.records.map((e) => Q(e.entry.className))), m = new Set(r.records.flatMap((e) => e.entry.kind === "component" ? [e.entry.name] : []));
		for (let i of e.records) {
			let e = `${i.entry.kind}:${i.entry.name}`;
			if ((c.get(e) ?? 0) > 1 && s.push($({
				aspect: "record",
				rule: "duplicate-record-id",
				message: `Record id "${i.entry.name}" is duplicated for kind "${i.entry.kind}" in this scope.`,
				record: i.entry.name,
				span: i.span
			})), (l.get(i.entry.name)?.size ?? 0) > 1) {
				let e = [...l.get(i.entry.name) ?? /* @__PURE__ */ new Set()].toSorted().join(", ");
				s.push($({
					aspect: "record",
					rule: "duplicate-record-id-cross-kind",
					message: `Record id "${i.entry.name}" is shared across kinds (${e}); use typed structure refs like @component ${i.entry.name}.`,
					record: i.entry.name,
					span: i.span
				}));
			}
			let a = new Set(i.entry.decorators ?? []), u = a.has("readonly") || a.has("frozen"), h = a.has("sealed") || a.has("frozen"), g = i.entry.refs ?? [], _ = i.entry.annotations ?? [];
			if (g.length) {
				let e = new Set(_.map((e) => e.ref));
				for (let t of g) e.has(t) || s.push($({
					aspect: "record",
					rule: "unknown-annotation-ref",
					message: `@ref ${t} has no matching annotation legend entry in "${i.entry.name}".`,
					record: i.entry.name,
					span: i.span
				}));
			}
			if (u) for (let [e, t] of i.propertyValues ?? /* @__PURE__ */ new Map()) t.size <= 1 || s.push($({
				aspect: "record",
				rule: "readonly-redefinition",
				message: `@${a.has("frozen") ? "frozen" : "readonly"} record "${i.entry.name}" redefines "${e}" with multiple values (${[...t].map((e) => `\`${e}\``).join(", ")}).`,
				record: i.entry.name,
				span: i.span
			}));
			if (h) for (let e of i.resetValueUsages ?? []) {
				let t = o(e.value);
				t && s.push($({
					aspect: "record",
					rule: "sealed-reset-value",
					message: `@${a.has("frozen") ? "frozen" : "sealed"} record "${i.entry.name}" uses disallowed reset-like value keyword "${t}" on "${e.property}".`,
					record: i.entry.name,
					span: e.span ?? i.span
				}));
			}
			if (i.entry.summary?.trim() || s.push($({
				aspect: "record",
				rule: "missing-summary",
				message: `Record "${i.entry.name}" has no @summary.`,
				record: i.entry.name,
				span: i.span,
				fix: Ig(i.span, "@summary TODO.")
			})), t?.component && i.entry.kind === "component" && i.entry.className && (t.component.test(Q(i.entry.className)) || s.push($({
				aspect: "record",
				rule: "component-name-case",
				message: `Component class "${i.entry.className}" doesn't match the configured name case.`,
				record: i.entry.name,
				span: i.span
			}))), i.entry.structure?.length || i.entry.structureVariants?.length) {
				let e = /* @__PURE__ */ new Set([
					Q(i.entry.className),
					...p,
					...i.entry.parts.flatMap((e) => [Q(e.name), ...(e.modifiers ?? []).map((e) => e.name)]),
					...i.entry.shadowParts.map((e) => Q(e.name)),
					...i.entry.states.map((e) => e.name),
					...i.entry.modifiers.map((e) => e.name),
					...i.entry.slots.map((e) => e.name)
				]), t = Q(i.entry.className), r = (e) => [...e.matchAll(Bg)].map((e) => e[1]), a = (e) => e.some((e) => r(e.selector).includes(t) || a(e.children) || (e.variants ?? []).some((e) => a(e.nodes))), o = i.entry.structureVariants?.length ? i.entry.structureVariants.map((e) => e.nodes) : [i.entry.structure ?? []];
				for (let t of o) for (let n of t) if (a(n.children)) for (let t of r(n.selector)) e.add(t);
				let c = Q(i.entry.className), l = i.entry.name && c.endsWith(i.entry.name) ? c.slice(0, c.length - i.entry.name.length) : "", u = (e) => l !== "" && e.startsWith(l) && m.has(e.slice(l.length)), h = /* @__PURE__ */ new Set(), g = /* @__PURE__ */ new Set(), _ = (t) => {
					for (let r of t) {
						if (r.colocated) {
							let e = `colocated:${r.colocated}`;
							if (!g.has(e)) {
								g.add(e);
								let t = f.get(r.colocated) ?? d.get(r.colocated), n = r.colocated.replace(/^[.#]/u, "");
								!t || t.size === 0 ? s.push($({
									aspect: "record",
									rule: "structure-unknown-record",
									message: `@structure co-locates "${r.colocated}" via :is(), but no documented record with selector "${r.colocated}" was found.`,
									record: i.entry.name,
									span: i.span
								})) : t.has("component") ? t.size > 1 && s.push($({
									aspect: "record",
									rule: "structure-ambiguous-record",
									message: `@structure :is() co-location "${r.colocated}" is ambiguous across kinds (${[...t].toSorted().join(", ")}); use a typed ref like @component ${n}.`,
									record: i.entry.name,
									span: i.span
								})) : s.push($({
									aspect: "record",
									rule: "structure-unknown-record",
									message: `@structure co-locates "${r.colocated}" via :is(), but "${r.colocated}" isn't documented as a component.`,
									record: i.entry.name,
									span: i.span
								}));
							}
						}
						let t = Wg(r.selector);
						if (t) {
							let e = `${t.kind ?? "*"}:${t.name}:${t.profile ?? ""}`;
							if (!g.has(e)) {
								g.add(e);
								let n = d.get(t.name);
								!n || n.size === 0 ? s.push($({
									aspect: "record",
									rule: "structure-unknown-record",
									message: `@structure references "${r.selector}", but no documented record named "${t.name}" was found.`,
									record: i.entry.name,
									span: i.span
								})) : t.kind ? n.has(t.kind) || s.push($({
									aspect: "record",
									rule: "structure-unknown-record",
									message: `@structure references "${r.selector}", but "${t.name}" isn't documented as kind "${t.kind}".`,
									record: i.entry.name,
									span: i.span
								})) : n.size > 1 && s.push($({
									aspect: "record",
									rule: "structure-ambiguous-record",
									message: `@structure reference "${r.selector}" is ambiguous across kinds (${[...n].toSorted().join(", ")}); use a typed ref like @component ${t.name}.`,
									record: i.entry.name,
									span: i.span
								}));
							}
							_(r.children);
						} else {
							for (let t of r.selector.matchAll(Bg)) {
								let r = t[1];
								h.has(r) || e.has(r) || u(r) || n.some((e) => Hg(e, r)) || (h.add(r), s.push($({
									aspect: "record",
									rule: "structure-unknown-selector",
									message: `@structure references ".${r}", which isn't the component class or a documented member (add it, or list it under structureIgnore).`,
									record: i.entry.name,
									span: i.span,
									data: { maskedName: r }
								})));
							}
							_(r.children);
							for (let e of r.variants ?? []) _(e.nodes);
						}
					}
				};
				for (let e of o) _(e);
			}
			if (i.entry.memberOf) {
				let e = i.entry.memberOf.component, t = d.get(e);
				if (!t || t.size === 0) s.push($({
					aspect: "record",
					rule: "member-of-unknown-component",
					message: `@memberOf references "${e}", but no documented record with that name was found.`,
					record: i.entry.name,
					span: i.span
				}));
				else if (i.entry.memberOf.private) {
					let t = r.records.find((t) => t.entry.name === e), n = t ? Gg(t.entry.structureVariants?.length ? t.entry.structureVariants.flatMap((e) => e.nodes) : t.entry.structure ?? [], Q(i.entry.className), i.entry.name) : !1;
					t && !n && s.push($({
						aspect: "record",
						rule: "private-member-orphaned",
						message: `"${i.entry.name}" declares @memberOf "${e}" private, but "${e}"'s own @structure never references it back.`,
						record: i.entry.name,
						span: i.span
					}));
				}
			}
			for (let e of i.entry.members ?? []) {
				let t = d.get(e);
				t && t.size !== 0 || s.push($({
					aspect: "record",
					rule: "members-unknown-component",
					message: `@members references "${e}", but no documented record with that name was found.`,
					record: i.entry.name,
					span: i.span
				}));
			}
			for (let e of i.entry.memberDeclarations ?? []) {
				if (!e.private) continue;
				let t = r.records.find((t) => t.entry.name === e.name && t.entry.kind === "component") ?? r.records.find((t) => t.entry.name === e.name);
				t && (t.entry.memberOf?.component === i.entry.name && t.entry.memberOf.private ? Gg(i.entry.structureVariants?.length ? i.entry.structureVariants.flatMap((e) => e.nodes) : i.entry.structure ?? [], Q(t.entry.className), t.entry.name) || s.push($({
					aspect: "record",
					rule: "private-member-orphaned",
					message: `"${i.entry.name}" declares @member "${e.name}" private, but "${i.entry.name}"'s own @structure never references it back.`,
					record: i.entry.name,
					span: i.span
				})) : s.push($({
					aspect: "record",
					rule: "private-member-orphaned",
					message: `"${i.entry.name}" declares @member "${e.name}" private, but "${e.name}" doesn't declare a matching @memberOf "${i.entry.name}" private.`,
					record: i.entry.name,
					span: i.span
				})));
			}
			for (let e of i.entry.modifiers) for (let t of e.affects ?? []) {
				let n = d.get(t.component);
				n && n.size !== 0 || s.push($({
					aspect: "record",
					rule: "affects-unknown-component",
					message: `Modifier "${e.name}" of "${i.entry.name}" declares @affects "${t.component}", but no documented record with that name was found.`,
					record: i.entry.name,
					span: i.span
				}));
			}
		}
		return s;
	},
	completions(e) {
		return e.entries.map((e) => ({
			label: Q(e.className),
			kind: "component",
			detail: e.kind,
			documentation: e.summary,
			deprecated: !!e.deprecated
		}));
	},
	hover(e, t, n = "full", r, i, a) {
		let o = t.componentForClass(e);
		if (!o) return;
		let s = (e) => t.matcher.selectorFor(e), c = (e) => `<span style="color:var(--vscode-editorWarning-foreground);">${e}</span>`, l = (e, t) => `<code style="color:var(--vscode-symbolIcon-${t}Foreground);">${e}</code>`, u = (e) => e ? ` — ${e}` : "", d = [`$(symbol-class) ${l(o.className, "class")}`, o.kind];
		o.releaseStage && d.push(o.releaseStage), o.since && d.push(`since ${o.since}`);
		let f = [d.join(" · ")], p = o.deprecated ? `$(warning) ${c("Deprecated")} — ${o.deprecated}` : void 0;
		if (n === "compact") {
			o.summary && f.push("", o.summary), p && f.push("", p);
			let e = [
				o.modifiers.length && `${o.modifiers.length} modifiers`,
				o.parts.length && `${o.parts.length} parts`,
				o.shadowParts.length && `${o.shadowParts.length} shadow parts`,
				o.pseudoElements.length && `${o.pseudoElements.length} pseudo-elements`,
				o.states.length && `${o.states.length} states`,
				o.cssPropertiesDeclared.length && `${o.cssPropertiesDeclared.length} custom properties`,
				o.functions.length && `${o.functions.length} functions`,
				o.conditions.length && `${o.conditions.length} conditions`
			].filter(Boolean);
			return e.length && f.push("", e.join(" · ")), { contents: f.join("\n") };
		}
		let m = (e, t) => {
			let i = n === "custom" ? r?.[e] ?? "auto" : "auto";
			return i === "off" ? "skip" : t ? "content" : i === "on" ? "empty" : "skip";
		}, h = {}, g = (e, t, n) => {
			let r = m(e, !!n?.trim());
			r !== "skip" && (h[e] = ["", `${t}${r === "content" ? n : "_—_"}`]);
		}, _ = (e, t, n, r) => {
			let i = m(e, r.length > 0);
			i !== "skip" && (h[e] = [
				"",
				`**$(${t}) ${n}**`,
				...i === "content" ? r : ["_—_"]
			]);
		};
		g("summary", "", o.summary);
		{
			let e = m("deprecated", !!o.deprecated);
			e !== "skip" && (h.deprecated = ["", e === "content" ? p : `$(warning) ${c("Deprecated")}`]);
		}
		g("remarks", "", o.remarks), g("accessibility", "$(accessibility) ", o.accessibility), _("modifiers", "symbol-property", "Modifiers", o.modifiers.map((e) => {
			let t = l(s(e.name), "field");
			if (e.deprecated) {
				let n = e.deprecated.canonical ? ` → ${l(s(e.deprecated.canonical), "field")}` : u(e.deprecated.note);
				return `- ${t} — ${c("deprecated")}${n}`;
			}
			return `- ${t}${u(e.description)}`;
		})), _("parts", "symbol-field", "Parts", o.parts.map((e) => `- ${l(`.${e.name}`, "field")}${u(e.description)}`)), _("shadowParts", "symbol-namespace", "Shadow parts", o.shadowParts.map((e) => `- ${l(`::part(${e.name})`, "field")}${u(e.description)}`)), _("pseudoElements", "symbol-misc", "Pseudo-elements", o.pseudoElements.map((e) => `- ${l(`::${e.name}`, "field")}${u(e.description)}`)), _("states", "symbol-event", "States", o.states.map((e) => `- ${l(e.kind === "custom" ? `:state(${e.name})` : `:${e.name}`, "variable")}${u(e.description)}`)), _("customProperties", "symbol-variable", "Custom properties", o.cssPropertiesDeclared.map((e) => {
			let t = e.syntax ? `: ${Fg(e.syntax)}` : "", n = e.defaultValue ? ` (default \`${e.defaultValue}\`)` : "";
			return `- ${l(e.name, "variable")}${t}${n}${u(e.description)}`;
		})), _("functions", "symbol-method", "Functions", o.functions.map((e) => `- ${l(`${e.name}()`, "method")}${u(e.description)}`)), _("slots", "symbol-parameter", "Slots", o.slots.map((e) => `- ${l(e.name, "field")}${u(e.description)}`)), _("animations", "play", "Animations", o.animations.map((e) => `- ${l(e.name, "method")}${u(e.description)}`)), _("layers", "layers", "Layers", o.layers.map((e) => `- ${l(e.name, "class")}${u(e.description)}`)), _("conditions", "filter", "Conditions", o.conditions.map((e) => `- \`@${e.type} ${e.query}\`${u(e.description)}`)), _("see", "references", "See also", o.see.map((e) => `- ${e}`)), _("todos", "checklist", "To do", o.todos.map((e) => `- ${e}`));
		{
			let e = m("structure", !!(o.structure?.length || o.structureVariants?.length));
			if (e !== "skip") {
				let t = ["", "**$(list-tree) Structure**"];
				e === "content" ? (o.structureDescription && t.push("", o.structureDescription), o.structureVariants?.length ? (t.push("", "```css"), o.structureVariants.forEach((e, n) => {
					n > 0 && t.push(""), t.push(`/* Variant: ${e.name ?? `Variant ${n + 1}`} */`), t.push(...Kg(e.nodes));
				}), t.push("```")) : t.push("", "```css", ...Kg(o.structure ?? []), "```")) : t.push("", "_—_"), h.structure = t;
			}
		}
		{
			let e = _n(o, a), t = m("examples", e.length > 0);
			if (t !== "skip") {
				let n = ["", `**$(book) Example${e.length > 1 ? "s" : ""}**`];
				if (t === "content") for (let t of e) {
					let e = t.trim();
					n.push("", /(^|\n)\s*```/u.test(e) ? e : `\`\`\`${e.includes("<") ? "html" : "css"}\n${e}\n\`\`\``);
				}
				else n.push("", "_—_");
				h.examples = n;
			}
		}
		for (let e of i?.length ? i : jg) {
			let t = h[e];
			t && f.push(...t);
		}
		return { contents: f.join("\n") };
	},
	definition(e, t) {
		let n = t.componentForClass(e);
		return n ? t.location(n.name, "record") : void 0;
	}
}, Jg = {
	model(e) {
		let t = [];
		for (let n of e.records) {
			let r = n.entry.name;
			for (let i of n.entry.modifiers) {
				let a = e.matcher.selectorFor(i.name), o = n.memberSpans.get(I("modifier", i.name)) ?? n.authoredModifierLines.get(i.name) ?? n.span;
				if (i.description?.trim() || i.deprecated || i.alias || !i.pattern && n.entry.modifiers.some((t) => t.pattern && t.name !== i.name && t.description?.trim() && e.matcher.matchesModifier(t.name, i.name)) || t.push($({
					aspect: "modifier",
					rule: "undocumented-modifier",
					message: `Modifier "${a}" of "${r}" has no @modifier description.`,
					record: r,
					span: o,
					fix: Ig(n.span, `@modifier ${i.name} — TODO.`)
				})), i.alias && !i.alias.canonical && t.push($({
					aspect: "modifier",
					rule: "alias-requires-canonical",
					message: `Aliased modifier "${a}" of "${r}" needs a canonical replacement ({@link}) or an alias target.`,
					record: r,
					span: o
				})), i.deprecated && !i.deprecated.canonical && !i.deprecated.note?.trim() && t.push($({
					aspect: "modifier",
					rule: "deprecated-requires-canonical",
					message: `Deprecated modifier "${a}" of "${r}" needs a canonical replacement ({@link}) or a note.`,
					record: r,
					span: o
				})), !n.entry.global) {
					let n = e.records.filter((t) => t.entry.global && t.entry.modifiers.some((t) => e.matcher.matchesModifier(t.name, i.name)));
					if (n.length > 0) {
						let e = n.map((e) => `"${e.entry.name}"`).join(", ");
						t.push({
							aspect: "modifier",
							rule: "conflicting-global-modifier",
							severity: "warning",
							message: `Modifier "${a}" of "${r}" conflicts with the same modifier in global record(s): ${e}.`,
							record: r,
							span: o
						});
					}
				}
			}
			let i = new Set(n.entry.modifiers.filter((e) => e.deprecated || e.alias || e.interaction).map((e) => e.name));
			for (let a of n.authoredModifiers) {
				if (i.has(a)) continue;
				let o = e.matcher.selectorFor(a);
				Vg(n.selectorText, o) || (n.entry.modifiers.find((e) => e.name === a)?.affects)?.some((t) => {
					let n = e.records.find((e) => e.entry.name === t.component);
					return n && Vg(n.selectorText, o);
				}) || t.push($({
					aspect: "modifier",
					rule: "name-not-in-css",
					message: `Documented modifier "${o}" of "${r}" is not defined by any selector.`,
					record: r,
					span: n.authoredModifierLines.get(a) ?? n.span
				}));
			}
		}
		return t;
	},
	classUsage(e, t) {
		if (!e.base || !t.matcher.looksLikeUsage(e.token, e.base)) return [];
		let n = t.componentForClass(e.base);
		if (!n) return [];
		let r = t.matcher.selectorFor(t.matcher.normalizeMember(e.token));
		if (!t.isModifier(e.base, e.token)) return [$({
			aspect: "modifier",
			rule: "unknown-modifier",
			message: `"${r}" is not a documented modifier of "${n.name}".`,
			record: n.name,
			span: e.loc
		})];
		let i = t.deprecationOf(e.base, e.token);
		if (i) {
			let a = i.canonical ? `use "${t.matcher.selectorFor(i.canonical)}"` : i.note ?? "no replacement given";
			return [$({
				aspect: "modifier",
				rule: "deprecated-modifier",
				message: `Modifier "${r}" of "${n.name}" is deprecated — ${a}.`,
				record: n.name,
				span: e.loc
			})];
		}
		return [];
	},
	completions(e, t) {
		let n = t.componentForClass(e);
		if (!n) return [];
		let r = /* @__PURE__ */ new Map();
		for (let e of t.records) if (e.entry.global && e.entry !== n) for (let n of e.entry.modifiers) {
			let e = t.matcher.normalizeMember(n.name);
			r.has(e) || r.set(e, n);
		}
		let i = n.modifiers.map((e) => {
			let n = t.matcher.normalizeMember(e.name), i = r.get(n), a = i && t.globalPrecedence === "global" ? i : e;
			return r.delete(n), {
				label: e.name,
				kind: "modifier",
				detail: a.prop,
				documentation: a.description,
				deprecated: !!a.deprecated,
				sortText: `0-${e.name}`
			};
		}), a = [...r.values()].map((e) => ({
			label: e.name,
			kind: "modifier",
			detail: e.prop,
			documentation: e.description ? `${e.description} (global)` : "(global)",
			deprecated: !!e.deprecated,
			sortText: `1-${e.name}`
		}));
		return [...i, ...a];
	},
	hover(e, t, n) {
		let r = n.componentForClass(e), i = r?.modifiers.find((e) => e.name === n.matcher.normalizeMember(t));
		if (!i) return;
		let a = [`\`${n.matcher.selectorFor(i.name)}\` — modifier of \`${r.className}\``];
		if (i.interaction && a.push("", "**Interaction** — a JS-toggled hook, not styled directly."), i.affects?.length) {
			let e = i.affects.map((e) => `\`${e.component}.${e.target}\`${e.description ? ` — ${e.description}` : ""}`);
			a.push("", `**Affects** — ${e.join("; ")}`);
		}
		if (i.description && a.push("", i.description), i.alias) {
			let e = i.alias.canonical ? `maps to \`${n.matcher.selectorFor(i.alias.canonical)}\`` : i.alias.note ?? "";
			a.push("", `**Alias** — ${e}`);
		}
		if (i.deprecated) {
			let e = i.deprecated.canonical ? `use \`${n.matcher.selectorFor(i.deprecated.canonical)}\`` : i.deprecated.note ?? "";
			a.push("", `**Deprecated** — ${e}`);
		}
		return { contents: a.join("\n") };
	},
	definition(e, t, n) {
		let r = n.componentForClass(e);
		return r ? n.location(r.name, I("modifier", n.matcher.normalizeMember(t))) : void 0;
	}
}, Yg = { model(e, t) {
	let n = [];
	for (let r of e.records) {
		let e = r.entry.name;
		for (let i of r.entry.parts) {
			if (!i.description?.trim()) {
				let t = `.${i.name}`;
				if ([...r.authoredParts.values()].some((e) => (e.match(/([^\s>~+]+)\s*$/u)?.[1] ?? e) === t)) continue;
				n.push($({
					aspect: "part",
					rule: "undocumented-part",
					message: `Part ".${i.name}" of "${e}" has no @part description.`,
					record: e,
					span: r.memberSpans.get(I("part", i.name)) ?? r.authoredPartLines.get(i.name) ?? r.span,
					fix: Ig(r.span, `@part .${i.name} — TODO.`)
				}));
			}
			t?.part && !t.part.test(i.name) && n.push($({
				aspect: "part",
				rule: "part-name-case",
				message: `Part ".${i.name}" of "${e}" doesn't match the configured name case.`,
				record: e,
				span: r.memberSpans.get(I("part", i.name)) ?? r.span
			}));
		}
		for (let [t, i] of r.authoredParts) Vg(r.selectorText, i) || n.push($({
			aspect: "part",
			rule: "name-not-in-css",
			message: `Documented part "${i}" of "${e}" is not defined by any selector.`,
			record: e,
			span: r.authoredPartLines.get(t) ?? r.span
		}));
	}
	return n;
} }, Xg = { model(e) {
	let t = [];
	for (let n of e.records) {
		let e = n.entry.name;
		for (let r of n.entry.shadowParts) r.description?.trim() || t.push($({
			aspect: "css-part",
			rule: "undocumented-css-part",
			message: `Shadow part "::part(${r.name})" of "${e}" has no @csspart description.`,
			record: e,
			span: n.memberSpans.get(I("shadow-part", r.name)) ?? n.span,
			fix: Ig(n.span, `@csspart ${r.name} — TODO.`)
		}));
	}
	return t;
} };
function Zg(e, t) {
	if (!e.base || e.token !== e.base || !e.elementName) return [];
	let n = t.componentForClass(e.base);
	if (!n) return [];
	let r = n.elements?.default;
	if (!r) return [];
	let i = e.elementName.toLowerCase();
	return Lg.test(i) || (r.any ? !r.exclude.includes(i) : r.allowed.includes(i)) ? [] : [$({
		aspect: "element",
		rule: "disallowed-element",
		message: `"${n.className}" is not documented for <${i}> by @element constraints.`,
		record: n.name,
		span: e.loc
	})];
}
function Qg(e, t) {
	if (!e.base) return [];
	let n = t.componentForClass(e.base);
	if (!n) return [];
	let r = Q(e.token);
	return n.states.some((e) => e.name === r) ? [] : [$({
		aspect: "state",
		rule: "unknown-state",
		message: `".${r}" is not a documented state of "${n.name}".`,
		record: n.name,
		span: e.loc
	})];
}
function $g(e, t) {
	if (!e.base) return [];
	let n = t.componentForClass(e.base);
	if (!n) return [];
	let r = Q(e.token);
	return n.parts.some((e) => e.name === r || e.modifiers?.some((e) => e.name === r)) ? [] : [$({
		aspect: "part",
		rule: "unknown-part",
		message: `".${r}" is not a documented part of "${n.name}".`,
		record: n.name,
		span: e.loc
	})];
}
function e_(e, t) {
	for (let n of e.records) {
		let e = n.entry.cssPropertiesDeclared.findIndex((e) => e.name === t);
		if (e >= 0) return {
			record: n,
			index: e
		};
	}
}
var t_ = {
	model(e) {
		let t = [];
		for (let { property: n, record: r } of e.allCustomProperties()) {
			if (!n.syntax || n.defaultValue === void 0) continue;
			let i = Eg(n.syntax, n.defaultValue);
			i.skipped || i.ok || t.push($({
				aspect: "custom-property",
				rule: "invalid-default-value",
				message: `Default \`${n.defaultValue}\` of \`${n.name}\` doesn't match its syntax \`${n.syntax}\`.`,
				record: r,
				span: e.location(r, I("property", n.name))?.span
			}));
		}
		return t;
	},
	assignment(e, t) {
		let n = e_(t, e.name);
		if (!n) return [];
		let r = n.record.entry.cssPropertiesDeclared[n.index];
		if (!r.syntax) return [];
		let i = Eg(r.syntax, e.value);
		return i.skipped || i.ok ? [] : [$({
			aspect: "custom-property",
			rule: "invalid-property-value",
			message: `\`${e.value}\` doesn't match the declared syntax \`${r.syntax}\` of \`${e.name}\`.`,
			record: n.record.entry.name,
			span: e.loc
		})];
	},
	propertyUsage(e, t, n) {
		let r = [];
		if (e.fallback) {
			let n = e_(t, e.name), i = n?.record.entry.cssPropertiesDeclared[n.index];
			if (i?.syntax) {
				let t = Eg(i.syntax, e.fallback);
				!t.skipped && !t.ok && r.push($({
					aspect: "custom-property",
					rule: "invalid-fallback-value",
					message: `\`var(${e.name}, …)\` fallback \`${e.fallback}\` doesn't match the declared syntax \`${i.syntax}\`.`,
					span: e.loc
				}));
			}
		}
		return n.propertyPrefix && e.name.startsWith(n.propertyPrefix) && !e_(t, e.name) && r.push($({
			aspect: "custom-property",
			rule: "unknown-custom-property",
			message: `\`${e.name}\` is not a documented custom property.`,
			span: e.loc
		})), r;
	},
	completions(e) {
		return e.allCustomProperties().map(({ property: e }) => ({
			label: e.name,
			kind: "property",
			detail: e.syntax,
			documentation: e.description
		}));
	},
	hover(e, t, n = t) {
		let r = e_(t, e), { declared: i, resolved: a } = n.resolveCustomProperty(e);
		if (!r && i === void 0) return;
		let o = r?.record.entry.cssPropertiesDeclared[r.index], s = [`\`${e}\`${o?.syntax ? ` — ${Fg(o.syntax)}` : ""}`], c = i ?? o?.defaultValue;
		return c && s.push("", `Value: \`${c}\``), a && s.push("", `Resolves to: \`${a}\``), o?.description && s.push("", o.description), { contents: s.join("\n") };
	},
	definition(e, t) {
		let n = e_(t, e);
		return n ? t.location(n.record.entry.name, I("property", e)) : void 0;
	}
};
function n_(e, t) {
	let n = [];
	for (let r of e) {
		let e = t[r.rule] ?? "warn";
		e !== "off" && n.push({
			...r,
			severity: e === "error" ? "error" : "warning"
		});
	}
	return n;
}
function r_(e, t = Dg, n, r, i, a) {
	return n_([
		...qg.model(e, n, r, i, a),
		...Jg.model(e),
		...Yg.model(e, n),
		...Xg.model(e),
		...t_.model(e)
	], t);
}
function i_(e, t, n = Dg) {
	return n_(e.flatMap((e) => t_.assignment(e, t)), n);
}
function a_(e, t, n = Dg) {
	return n_(e.flatMap((e) => {
		let n = Zg(e, t), r = e.base ? t.matcher.usageKind(e.token, e.base) : void 0;
		return r === "state" ? [...n, ...Qg(e, t)] : r === "element" ? [...n, ...$g(e, t)] : [...n, ...Jg.classUsage(e, t)];
	}), n);
}
// ../packages/embedded/dist/index.mjs
function o_(e, t) {
	let n = 0;
	for (t += 1; t < e.length; t++) {
		let r = e[t];
		if (r === "{") n++;
		else if (r === "}") {
			if (n--, n === 0) return t + 1;
		} else r === "'" || r === "\"" ? t = s_(e, t, r) : r === "`" && (t = c_(e, t));
	}
	return t;
}
function s_(e, t, n) {
	for (t += 1; t < e.length; t++) if (e[t] === "\\") t++;
	else if (e[t] === n) return t;
	return t;
}
function c_(e, t) {
	for (t += 1; t < e.length; t++) if (e[t] === "\\") t++;
	else if (e[t] === "`") return t;
	else e[t] === "$" && e[t + 1] === "{" && (t = o_(e, t) - 1);
	return t;
}
var l_ = /<([A-Za-z][\w.-]*)\b([^>]*)>/gu, u_ = /(?<![:\w-])(?:className|class)\s*=\s*("([^"]*)"|'([^']*)')/gu, d_ = /(?<![:\w-])(?:className|class)\s*=\s*\{([^{}]*)\}/gu, f_ = /(?::class|v-bind:class)\s*=\s*("([^"]*)"|'([^']*)')/gu, p_ = /\bclass:([\w-]+)/gu, m_ = /(["'`])((?:(?!\1)[\s\S])*)\1/gu, h_ = /\S+/gu, g_ = [
	/<!--[\s\S]*?-->/gu,
	/\/\*[\s\S]*?\*\//gu,
	/(?<![:/])\/\/[^\n]*/gu
];
function __(e) {
	let t = e;
	for (let e = 0; e < t.length; e++) if (t[e] === "$" && t[e + 1] === "{") {
		let n = o_(t, e);
		t = t.slice(0, e) + " ".repeat(n - e) + t.slice(n);
	}
	return t;
}
function v_(e) {
	let t = [];
	for (let n of g_) for (let r of e.matchAll(n)) t.push([r.index ?? 0, (r.index ?? 0) + r[0].length]);
	if (t.length === 0) return e;
	let n = Array.from({ length: e.length }, (t, n) => e[n]);
	for (let [r, i] of t) for (let t = r; t < i && t < e.length; t++) n[t] !== "\n" && (n[t] = " ");
	return n.join("");
}
function y_(e) {
	let t = [], n = v_(e);
	for (let e of n.matchAll(l_)) {
		let n = e[2];
		if (!n) continue;
		let r = e[1]?.toLowerCase(), i = (e.index ?? 0) + e[0].length - 1 - n.length, a = [], o = (e, t) => {
			for (let n of e.matchAll(h_)) {
				let e = t + (n.index ?? 0);
				a.push({
					token: n[0],
					start: e,
					end: e + n[0].length
				});
			}
		}, s = (e, t) => {
			for (let n of e.matchAll(m_)) {
				let e = n[1] === "`" ? __(n[2]) : n[2];
				o(e, t + (n.index ?? 0) + 1);
			}
		};
		for (let e of n.matchAll(u_)) {
			let t = e[2] ?? e[3] ?? "";
			o(t, i + (e.index ?? 0) + e[0].length - 1 - t.length);
		}
		for (let e of n.matchAll(d_)) s(e[1], i + (e.index ?? 0) + e[0].length - 1 - e[1].length);
		for (let e of n.matchAll(f_)) {
			let t = e[2] ?? e[3] ?? "";
			s(t, i + (e.index ?? 0) + e[0].length - 1 - t.length);
		}
		for (let e of n.matchAll(p_)) {
			let t = i + (e.index ?? 0) + e[0].length - e[1].length;
			a.push({
				token: e[1],
				start: t,
				end: t + e[1].length
			});
		}
		a.length && t.push({
			tokens: a,
			...r ? { elementName: r } : {}
		});
	}
	return t;
}
export { a_ as checkClassUsage, i_ as checkPropertyAssignments, zr as createIndex, Br as cssValueSites, r_ as lintModel, yg as mdnUrlForType, yr as parseCssDocs, Pg as resolveNaming, Ag as resolveRuleSeverities, y_ as scanClassUsages, hn as toMermaid };
