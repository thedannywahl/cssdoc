import { n as e } from "./rolldown-runtime-FLdVVtjm.js";
// node_modules/.pnpm/@cssdoc+spec@0.20.1/node_modules/@cssdoc/spec/dist/index.mjs
var t, n, r, i;
function a() {
	return (a = e((() => {
		t = [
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
				name: "declaration",
				kind: "record",
				recordKind: "declaration",
				description: "Opens a custom-property or custom-function declaration record."
			},
			{
				name: "selector",
				kind: "block",
				description: "Declares the record's base CSS selector when it isn't a plain class."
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
		], t.map((e) => e.name), n = (e) => t.filter((t) => t.kind === e).map((e) => e.name), r = (e) => t.filter((t) => t.argument === e).map((e) => e.name), i = {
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
		}, [...new Set(Object.values(i).flatMap((e) => e))].toSorted((e, t) => e.localeCompare(t));
	})))();
}
export { a as i, r as n, n as r, t };
