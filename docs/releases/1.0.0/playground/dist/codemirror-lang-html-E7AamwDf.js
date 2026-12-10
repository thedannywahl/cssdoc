import { n as e } from "./rolldown-runtime-FLdVVtjm.js";
import { T as t, o as n } from "./codemirror-state-BxyWgW5z.js";
import { r, y as i } from "./codemirror-view-BTPHo2ee.js";
import { E as a, S as o, h as s, i as c, o as l, r as ee, v as u } from "./codemirror-language-B_IFfHJq.js";
import { i as d, n as f, t as p } from "./codemirror-lang-css-RmBj6b5x.js";
import { n as m, r as h, t as g } from "./lezer-html-CAfp-jvH.js";
import { a as _, i as v, n as y, o as te, r as b, t as x } from "./codemirror-lang-javascript-CPY9lFTb.js";
// node_modules/.pnpm/@codemirror+lang-html@6.4.12/node_modules/@codemirror/lang-html/dist/index.js
function S(e, t, n = e.length) {
	if (!t) return "";
	let r = t.firstChild, i = r && r.getChild("TagName");
	return i ? e.sliceString(i.from, Math.min(i.to, n)) : "";
}
function C(e, t = !1) {
	for (; e; e = e.parent) if (e.name == "Element") {
		if (t) t = !1;
		else return e;
	}
	return null;
}
function w(e, t, n) {
	return n.tags[S(e, C(t))]?.children || n.allTags;
}
function T(e, t) {
	let n = [];
	for (let r = C(t); r && !r.type.isTop; r = C(r.parent)) {
		let i = S(e, r);
		if (i && r.lastChild.name == "CloseTag") break;
		i && n.indexOf(i) < 0 && (t.name == "EndTag" || t.from >= r.firstChild.to) && n.push(i);
	}
	return n;
}
function E(e, t, n, r, i) {
	let a = /\s*>/.test(e.sliceDoc(i, i + 5)) ? "" : ">", o = C(n, n.name == "StartTag" || n.name == "TagName");
	return {
		from: r,
		to: i,
		options: w(e.doc, o, t).map((e) => ({
			label: e,
			type: "type"
		})).concat(T(e.doc, n).map((e, t) => ({
			label: "/" + e,
			apply: "/" + e + a,
			type: "type",
			boost: 99 - t
		}))),
		validFor: /^\/?[:\-\.\w\u00b7-\uffff]*$/
	};
}
function D(e, t, n, r) {
	let i = /\s*>/.test(e.sliceDoc(r, r + 5)) ? "" : ">";
	return {
		from: n,
		to: r,
		options: T(e.doc, t).map((e, t) => ({
			label: e,
			apply: e + i,
			type: "type",
			boost: 99 - t
		})),
		validFor: G
	};
}
function O(e, t, n, r) {
	let i = [], a = 0;
	for (let r of w(e.doc, n, t)) i.push({
		label: "<" + r,
		type: "type"
	});
	for (let t of T(e.doc, n)) i.push({
		label: "</" + t + ">",
		type: "type",
		boost: 99 - a++
	});
	return {
		from: r,
		to: r,
		options: i,
		validFor: /^<\/?[:\-\.\w\u00b7-\uffff]*$/
	};
}
function k(e, t, n, r, i) {
	let a = C(n), o = a ? t.tags[S(e.doc, a)] : null, s = o && o.attrs ? Object.keys(o.attrs) : [];
	return {
		from: r,
		to: i,
		options: (o && o.globalAttrs === !1 ? s : s.length ? s.concat(t.globalAttrNames) : t.globalAttrNames).map((e) => ({
			label: e,
			type: "property"
		})),
		validFor: G
	};
}
function A(e, t, n, r, i) {
	let a = n.parent?.getChild("AttributeName"), o = [], s;
	if (a) {
		let c = e.sliceDoc(a.from, a.to), l = t.globalAttrs[c];
		if (!l) {
			let r = C(n), i = r ? t.tags[S(e.doc, r)] : null;
			l = i?.attrs && i.attrs[c];
		}
		if (l) {
			let t = e.sliceDoc(r, i).toLowerCase(), n = "\"", a = "\"";
			/^['"]/.test(t) ? (s = t[0] == "\"" ? /^[^"]*$/ : /^[^']*$/, n = "", a = e.sliceDoc(i, i + 1) == t[0] ? "" : t[0], t = t.slice(1), r++) : s = /^[^\s<>='"]*$/;
			for (let e of l) o.push({
				label: e,
				apply: n + e + a,
				type: "constant"
			});
		}
	}
	return {
		from: r,
		to: i,
		options: o,
		validFor: s
	};
}
function j(e, t) {
	let { state: n, pos: r } = t, i = a(n).resolveInner(r, -1), o = i.resolve(r);
	for (let e = r, t; o == i && (t = i.childBefore(e));) {
		let n = t.lastChild;
		if (!n || !n.type.isError || n.from < n.to) break;
		o = i = t, e = n.from;
	}
	return i.name == "TagName" ? i.parent && /CloseTag$/.test(i.parent.name) ? D(n, i, i.from, r) : E(n, e, i, i.from, r) : i.name == "StartTag" || i.name == "IncompleteTag" ? E(n, e, i, r, r) : i.name == "StartCloseTag" || i.name == "IncompleteCloseTag" ? D(n, i, r, r) : i.name == "OpenTag" || i.name == "SelfClosingTag" || i.name == "AttributeName" ? k(n, e, i, i.name == "AttributeName" ? i.from : r, r) : i.name == "Is" || i.name == "AttributeValue" || i.name == "UnquotedAttributeValue" ? A(n, e, i, i.name == "Is" ? r : i.from, r) : t.explicit && (o.name == "Element" || o.name == "Text" || o.name == "Document") ? O(n, e, i, r) : null;
}
function M(e) {
	let { extraTags: t, extraGlobalAttributes: n } = e, r = n || t ? new W(t, n) : W.default;
	return (e) => j(r, e);
}
function N(e = {}) {
	let t = "", n;
	e.matchClosingTags === !1 && (t = "noMatch"), e.selfClosingTags === !0 && (t = (t ? t + " " : "") + "selfClosing"), (e.nestedLanguages && e.nestedLanguages.length || e.nestedAttributes && e.nestedAttributes.length) && (n = g((e.nestedLanguages || []).concat(q), (e.nestedAttributes || []).concat(J)));
	let r = n ? Y.configure({
		wrap: n,
		dialect: t
	}) : t ? X.configure({ dialect: t }) : X;
	return new c(r, [
		X.data.of({ autocomplete: M(e) }),
		e.autoCloseTags === !1 ? [] : Q,
		y().support,
		p().support
	]);
}
function P(e, t, n) {
	for (;;) {
		if (t.lastChild?.name != "CloseTag") return !1;
		let r = t.parent;
		if (!r || S(e, r) != n) return !0;
		t = r;
	}
}
var F, I, L, R, z, B, V, H, U, W, G, K, q, J, Y, X, Z, Q;
function $() {
	return ($ = e((() => {
		m(), d(), x(), i(), t(), o(), F = [
			"_blank",
			"_self",
			"_top",
			"_parent"
		], I = [
			"ascii",
			"utf-8",
			"utf-16",
			"latin1",
			"latin1"
		], L = [
			"get",
			"post",
			"put",
			"delete"
		], R = [
			"application/x-www-form-urlencoded",
			"multipart/form-data",
			"text/plain"
		], z = ["true", "false"], B = {}, V = {
			a: { attrs: {
				href: null,
				ping: null,
				type: null,
				media: null,
				target: F,
				hreflang: null
			} },
			abbr: B,
			address: B,
			area: { attrs: {
				alt: null,
				coords: null,
				href: null,
				target: null,
				ping: null,
				media: null,
				hreflang: null,
				type: null,
				shape: [
					"default",
					"rect",
					"circle",
					"poly"
				]
			} },
			article: B,
			aside: B,
			audio: { attrs: {
				src: null,
				mediagroup: null,
				crossorigin: ["anonymous", "use-credentials"],
				preload: [
					"none",
					"metadata",
					"auto"
				],
				autoplay: ["autoplay"],
				loop: ["loop"],
				controls: ["controls"]
			} },
			b: B,
			base: { attrs: {
				href: null,
				target: F
			} },
			bdi: B,
			bdo: B,
			blockquote: { attrs: { cite: null } },
			body: B,
			br: B,
			button: { attrs: {
				form: null,
				formaction: null,
				name: null,
				value: null,
				autofocus: ["autofocus"],
				disabled: ["autofocus"],
				formenctype: R,
				formmethod: L,
				formnovalidate: ["novalidate"],
				formtarget: F,
				type: [
					"submit",
					"reset",
					"button"
				]
			} },
			canvas: { attrs: {
				width: null,
				height: null
			} },
			caption: B,
			center: B,
			cite: B,
			code: B,
			col: { attrs: { span: null } },
			colgroup: { attrs: { span: null } },
			command: { attrs: {
				type: [
					"command",
					"checkbox",
					"radio"
				],
				label: null,
				icon: null,
				radiogroup: null,
				command: null,
				title: null,
				disabled: ["disabled"],
				checked: ["checked"]
			} },
			data: { attrs: { value: null } },
			datagrid: { attrs: {
				disabled: ["disabled"],
				multiple: ["multiple"]
			} },
			datalist: { attrs: { data: null } },
			dd: B,
			del: { attrs: {
				cite: null,
				datetime: null
			} },
			details: { attrs: { open: ["open"] } },
			dfn: B,
			div: B,
			dl: B,
			dt: B,
			em: B,
			embed: { attrs: {
				src: null,
				type: null,
				width: null,
				height: null
			} },
			eventsource: { attrs: { src: null } },
			fieldset: { attrs: {
				disabled: ["disabled"],
				form: null,
				name: null
			} },
			figcaption: B,
			figure: B,
			footer: B,
			form: { attrs: {
				action: null,
				name: null,
				"accept-charset": I,
				autocomplete: ["on", "off"],
				enctype: R,
				method: L,
				novalidate: ["novalidate"],
				target: F
			} },
			h1: B,
			h2: B,
			h3: B,
			h4: B,
			h5: B,
			h6: B,
			head: { children: [
				"title",
				"base",
				"link",
				"style",
				"meta",
				"script",
				"noscript",
				"command"
			] },
			header: B,
			hgroup: B,
			hr: B,
			html: { attrs: { manifest: null } },
			i: B,
			iframe: { attrs: {
				src: null,
				srcdoc: null,
				name: null,
				width: null,
				height: null,
				sandbox: [
					"allow-top-navigation",
					"allow-same-origin",
					"allow-forms",
					"allow-scripts"
				],
				seamless: ["seamless"]
			} },
			img: { attrs: {
				alt: null,
				src: null,
				ismap: null,
				usemap: null,
				width: null,
				height: null,
				crossorigin: ["anonymous", "use-credentials"]
			} },
			input: { attrs: {
				alt: null,
				dirname: null,
				form: null,
				formaction: null,
				height: null,
				list: null,
				max: null,
				maxlength: null,
				min: null,
				name: null,
				pattern: null,
				placeholder: null,
				size: null,
				src: null,
				step: null,
				value: null,
				width: null,
				accept: [
					"audio/*",
					"video/*",
					"image/*"
				],
				autocomplete: ["on", "off"],
				autofocus: ["autofocus"],
				checked: ["checked"],
				disabled: ["disabled"],
				formenctype: R,
				formmethod: L,
				formnovalidate: ["novalidate"],
				formtarget: F,
				multiple: ["multiple"],
				readonly: ["readonly"],
				required: ["required"],
				type: [
					"hidden",
					"text",
					"search",
					"tel",
					"url",
					"email",
					"password",
					"datetime",
					"date",
					"month",
					"week",
					"time",
					"datetime-local",
					"number",
					"range",
					"color",
					"checkbox",
					"radio",
					"file",
					"submit",
					"image",
					"reset",
					"button"
				]
			} },
			ins: { attrs: {
				cite: null,
				datetime: null
			} },
			kbd: B,
			keygen: { attrs: {
				challenge: null,
				form: null,
				name: null,
				autofocus: ["autofocus"],
				disabled: ["disabled"],
				keytype: ["RSA"]
			} },
			label: { attrs: {
				for: null,
				form: null
			} },
			legend: B,
			li: { attrs: { value: null } },
			link: { attrs: {
				href: null,
				type: null,
				hreflang: null,
				media: null,
				sizes: [
					"all",
					"16x16",
					"16x16 32x32",
					"16x16 32x32 64x64"
				]
			} },
			map: { attrs: { name: null } },
			mark: B,
			menu: { attrs: {
				label: null,
				type: [
					"list",
					"context",
					"toolbar"
				]
			} },
			meta: { attrs: {
				content: null,
				charset: I,
				name: [
					"viewport",
					"application-name",
					"author",
					"description",
					"generator",
					"keywords"
				],
				"http-equiv": [
					"content-language",
					"content-type",
					"default-style",
					"refresh"
				]
			} },
			meter: { attrs: {
				value: null,
				min: null,
				low: null,
				high: null,
				max: null,
				optimum: null
			} },
			nav: B,
			noscript: B,
			object: { attrs: {
				data: null,
				type: null,
				name: null,
				usemap: null,
				form: null,
				width: null,
				height: null,
				typemustmatch: ["typemustmatch"]
			} },
			ol: {
				attrs: {
					reversed: ["reversed"],
					start: null,
					type: [
						"1",
						"a",
						"A",
						"i",
						"I"
					]
				},
				children: [
					"li",
					"script",
					"template",
					"ul",
					"ol"
				]
			},
			optgroup: { attrs: {
				disabled: ["disabled"],
				label: null
			} },
			option: { attrs: {
				disabled: ["disabled"],
				label: null,
				selected: ["selected"],
				value: null
			} },
			output: { attrs: {
				for: null,
				form: null,
				name: null
			} },
			p: B,
			param: { attrs: {
				name: null,
				value: null
			} },
			pre: B,
			progress: { attrs: {
				value: null,
				max: null
			} },
			q: { attrs: { cite: null } },
			rp: B,
			rt: B,
			ruby: B,
			samp: B,
			script: { attrs: {
				type: ["text/javascript"],
				src: null,
				async: ["async"],
				defer: ["defer"],
				charset: I
			} },
			section: B,
			select: { attrs: {
				form: null,
				name: null,
				size: null,
				autofocus: ["autofocus"],
				disabled: ["disabled"],
				multiple: ["multiple"]
			} },
			slot: { attrs: { name: null } },
			small: B,
			source: { attrs: {
				src: null,
				type: null,
				media: null
			} },
			span: B,
			strong: B,
			style: { attrs: {
				type: ["text/css"],
				media: null,
				scoped: null
			} },
			sub: B,
			summary: B,
			sup: B,
			table: B,
			tbody: B,
			td: { attrs: {
				colspan: null,
				rowspan: null,
				headers: null
			} },
			template: B,
			textarea: { attrs: {
				dirname: null,
				form: null,
				maxlength: null,
				name: null,
				placeholder: null,
				rows: null,
				cols: null,
				autofocus: ["autofocus"],
				disabled: ["disabled"],
				readonly: ["readonly"],
				required: ["required"],
				wrap: ["soft", "hard"]
			} },
			tfoot: B,
			th: { attrs: {
				colspan: null,
				rowspan: null,
				headers: null,
				scope: [
					"row",
					"col",
					"rowgroup",
					"colgroup"
				]
			} },
			thead: B,
			time: { attrs: { datetime: null } },
			title: B,
			tr: B,
			track: { attrs: {
				src: null,
				label: null,
				default: null,
				kind: [
					"subtitles",
					"captions",
					"descriptions",
					"chapters",
					"metadata"
				],
				srclang: null
			} },
			ul: { children: [
				"li",
				"script",
				"template",
				"ul",
				"ol"
			] },
			var: B,
			video: { attrs: {
				src: null,
				poster: null,
				width: null,
				height: null,
				crossorigin: ["anonymous", "use-credentials"],
				preload: [
					"auto",
					"metadata",
					"none"
				],
				autoplay: ["autoplay"],
				mediagroup: ["movie"],
				muted: ["muted"],
				controls: ["controls"]
			} },
			wbr: B
		}, H = {
			accesskey: null,
			class: null,
			contenteditable: z,
			contextmenu: null,
			dir: [
				"ltr",
				"rtl",
				"auto"
			],
			draggable: [
				"true",
				"false",
				"auto"
			],
			dropzone: [
				"copy",
				"move",
				"link",
				"string:",
				"file:"
			],
			hidden: ["hidden"],
			id: null,
			inert: ["inert"],
			itemid: null,
			itemprop: null,
			itemref: null,
			itemscope: ["itemscope"],
			itemtype: null,
			lang: [
				"ar",
				"bn",
				"de",
				"en-GB",
				"en-US",
				"es",
				"fr",
				"hi",
				"id",
				"ja",
				"pa",
				"pt",
				"ru",
				"tr",
				"zh"
			],
			spellcheck: z,
			autocorrect: z,
			autocapitalize: z,
			style: null,
			tabindex: null,
			title: null,
			translate: ["yes", "no"],
			rel: [
				"stylesheet",
				"alternate",
				"author",
				"bookmark",
				"help",
				"license",
				"next",
				"nofollow",
				"noreferrer",
				"prefetch",
				"prev",
				"search",
				"tag"
			],
			role: /*@__PURE__*/ "alert application article banner button cell checkbox complementary contentinfo dialog document feed figure form grid gridcell heading img list listbox listitem main navigation region row rowgroup search switch tab table tabpanel textbox timer".split(" "),
			"aria-activedescendant": null,
			"aria-atomic": z,
			"aria-autocomplete": [
				"inline",
				"list",
				"both",
				"none"
			],
			"aria-busy": z,
			"aria-checked": [
				"true",
				"false",
				"mixed",
				"undefined"
			],
			"aria-controls": null,
			"aria-describedby": null,
			"aria-disabled": z,
			"aria-dropeffect": null,
			"aria-expanded": [
				"true",
				"false",
				"undefined"
			],
			"aria-flowto": null,
			"aria-grabbed": [
				"true",
				"false",
				"undefined"
			],
			"aria-haspopup": z,
			"aria-hidden": z,
			"aria-invalid": [
				"true",
				"false",
				"grammar",
				"spelling"
			],
			"aria-label": null,
			"aria-labelledby": null,
			"aria-level": null,
			"aria-live": [
				"off",
				"polite",
				"assertive"
			],
			"aria-multiline": z,
			"aria-multiselectable": z,
			"aria-owns": null,
			"aria-posinset": null,
			"aria-pressed": [
				"true",
				"false",
				"mixed",
				"undefined"
			],
			"aria-readonly": z,
			"aria-relevant": null,
			"aria-required": z,
			"aria-selected": [
				"true",
				"false",
				"undefined"
			],
			"aria-setsize": null,
			"aria-sort": [
				"ascending",
				"descending",
				"none",
				"other"
			],
			"aria-valuemax": null,
			"aria-valuemin": null,
			"aria-valuenow": null,
			"aria-valuetext": null
		}, U = /*@__PURE__*/ "beforeunload copy cut dragstart dragover dragleave dragenter dragend drag paste focus blur change click load mousedown mouseenter mouseleave mouseup keydown keyup resize scroll unload".split(" ").map((e) => "on" + e);
		for (let e of U) H[e] = null;
		W = class {
			constructor(e, t) {
				this.tags = {
					...V,
					...e
				}, this.globalAttrs = {
					...H,
					...t
				}, this.allTags = Object.keys(this.tags), this.globalAttrNames = Object.keys(this.globalAttrs);
			}
		}, W.default = /*@__PURE__*/ new W(), G = /^[:\-\.\w\u00b7-\uffff]*$/, K = /*@__PURE__*/ b.parser.configure({ top: "SingleExpression" }), q = [
			{
				tag: "script",
				attrs: (e) => e.type == "text/typescript" || e.lang == "ts",
				parser: te.parser
			},
			{
				tag: "script",
				attrs: (e) => e.type == "text/babel" || e.type == "text/jsx",
				parser: v.parser
			},
			{
				tag: "script",
				attrs: (e) => e.type == "text/typescript-jsx",
				parser: _.parser
			},
			{
				tag: "script",
				attrs(e) {
					return /^(importmap|speculationrules|application\/(.+\+)?json)$/i.test(e.type);
				},
				parser: K
			},
			{
				tag: "script",
				attrs(e) {
					return !e.type || /^(?:text|application)\/(?:x-)?(?:java|ecma)script$|^module$|^$/i.test(e.type);
				},
				parser: b.parser
			},
			{
				tag: "style",
				attrs(e) {
					return (!e.lang || e.lang == "css") && (!e.type || /^(text\/)?(x-)?(stylesheet|css)$/i.test(e.type));
				},
				parser: f.parser
			}
		], J = /*@__PURE__*/ [{
			name: "style",
			parser: /*@__PURE__*/ f.parser.configure({ top: "Styles" })
		}].concat(/*@__PURE__*/ U.map((e) => ({
			name: e,
			parser: b.parser
		}))), Y = /*@__PURE__*/ ee.define({
			name: "html",
			parser: /*@__PURE__*/ h.configure({ props: [
				/*@__PURE__*/ u.add({
					Element(e) {
						let t = /^(\s*)(<\/)?/.exec(e.textAfter);
						return e.node.to <= e.pos + t[0].length ? e.continue() : e.lineIndent(e.node.from) + (t[2] ? 0 : e.unit);
					},
					"OpenTag CloseTag SelfClosingTag"(e) {
						return e.column(e.node.from) + e.unit;
					},
					Document(e) {
						if (e.pos + /\s*/.exec(e.textAfter)[0].length < e.node.to) return e.continue();
						let t = null, n;
						for (let n = e.node;;) {
							let e = n.lastChild;
							if (!e || e.name != "Element" || e.to != n.to) break;
							t = n = e;
						}
						return t && !((n = t.lastChild) && (n.name == "CloseTag" || n.name == "SelfClosingTag")) ? e.lineIndent(t.from) + e.unit : null;
					}
				}),
				/*@__PURE__*/ s.add({ Element(e) {
					let t = e.firstChild, n = e.lastChild;
					return !t || t.name != "OpenTag" ? null : {
						from: t.to,
						to: n.name == "CloseTag" ? n.from : e.to
					};
				} }),
				/*@__PURE__*/ l.add({ "OpenTag CloseTag": (e) => e.getChild("TagName") })
			] }),
			languageData: {
				commentTokens: { block: {
					open: "<!--",
					close: "-->"
				} },
				indentOnInput: /^\s*<\/\w+\W$/,
				wordChars: "-_"
			}
		}), X = /*@__PURE__*/ Y.configure({ wrap: /*@__PURE__*/ g(q, J) }), Z = /*@__PURE__*/ new Set(/*@__PURE__*/ "area base br col command embed frame hr img input keygen link meta param source track wbr menuitem".split(" ")), Q = /*@__PURE__*/ r.inputHandler.of((e, t, r, i, o) => {
			if (e.composing || e.state.readOnly || t != r || i != ">" && i != "/" || !X.isActiveAt(e.state, t, -1)) return !1;
			let s = o(), { state: c } = s, l = c.changeByRange((e) => {
				let t = c.doc.sliceString(e.from - 1, e.to) == i, { head: r } = e, o = a(c).resolveInner(r, -1), s;
				if (t && i == ">" && o.name == "EndTag") {
					let t = o.parent;
					if ((s = S(c.doc, t.parent, r)) && !Z.has(s) && !P(c.doc, t.parent, s)) return {
						range: e,
						changes: {
							from: r,
							to: r + +(c.doc.sliceString(r, r + 1) === ">"),
							insert: `</${s}>`
						}
					};
				} else if (t && i == "/" && o.name == "IncompleteCloseTag") {
					let e = o.parent;
					if (o.from == r - 2 && e.lastChild?.name != "CloseTag" && (s = S(c.doc, e, r)) && !Z.has(s)) {
						let e = r + +(c.doc.sliceString(r, r + 1) === ">"), t = `${s}>`;
						return {
							range: n.cursor(r + t.length, -1),
							changes: {
								from: r,
								to: e,
								insert: t
							}
						};
					}
				}
				return { range: e };
			});
			return !l.changes.empty && (e.dispatch([s, c.update(l, {
				userEvent: "input.complete",
				scrollIntoView: !0
			})]), !0);
		});
	})))();
}
$();
export { N as html };
