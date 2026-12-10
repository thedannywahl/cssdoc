import { n as e } from "./rolldown-runtime-FLdVVtjm.js";
import { n as t, t as n } from "./mdast-util-to-string-BHZvEtCA.js";
import { n as r, t as i } from "./decode-named-character-reference-BpDHbg2W.js";
import { t as a } from "./micromark-util-decode-numeric-character-reference-CoaFI62m.js";
import { n as o } from "./micromark-util-normalize-identifier-BHAfD46s.js";
import { a as s, i as c, n as l, o as u, r as d, t as f } from "./micromark-9Fi1XT5Z.js";
import { n as p, t as m } from "./micromark-util-decode-string-D6Vj_RtK.js";
import { n as h } from "./unist-util-stringify-position-kmNkb_UY.js";
// node_modules/.pnpm/mdast-util-from-markdown@2.1.0_supports-color@7.2.0/node_modules/mdast-util-from-markdown/lib/index.js
function g(e, t, n) {
	return t && typeof t == "object" && (n = t, t = void 0), _(n)(c(u(n).document().write(l()(e, t, !0))));
}
function _(e) {
	let n = {
		afterExit: [],
		beforeEnter: [],
		transforms: [],
		canContainEols: [
			"emphasis",
			"fragment",
			"heading",
			"paragraph",
			"strong"
		],
		enter: {
			autolink: u(Q),
			autolinkProtocol: A,
			autolinkEmail: A,
			atxHeading: u(Y),
			blockQuote: u(le),
			characterEscape: A,
			characterReference: A,
			codeFenced: u(J),
			codeFencedFenceInfo: d,
			codeFencedFenceMeta: d,
			codeIndented: u(J, d),
			codeText: u(ue, d),
			codeTextData: A,
			data: A,
			codeFlowValue: A,
			definition: u(de),
			definitionDestinationString: d,
			definitionLabelString: d,
			definitionTitleString: d,
			emphasis: u(fe),
			hardBreakEscape: u(X),
			hardBreakTrailing: u(X),
			htmlFlow: u(Z, d),
			htmlFlowData: A,
			htmlText: u(Z, d),
			htmlTextData: A,
			image: u(pe),
			label: d,
			link: u(Q),
			listItem: u(me),
			listItemValue: C,
			listOrdered: u($, b),
			listUnordered: u($),
			paragraph: u(he),
			reference: oe,
			referenceString: d,
			resourceDestinationString: d,
			resourceTitleString: d,
			setextHeading: u(Y),
			strong: u(ge),
			thematicBreak: u(ve)
		},
		exit: {
			atxHeading: p(),
			atxHeadingSequence: ie,
			autolink: p(),
			autolinkEmail: ce,
			autolinkProtocol: se,
			blockQuote: p(),
			characterEscapeValue: j,
			characterReferenceMarkerHexadecimal: G,
			characterReferenceMarkerNumeric: G,
			characterReferenceValue: K,
			characterReference: q,
			codeFenced: p(D),
			codeFencedFence: E,
			codeFencedFenceInfo: w,
			codeFencedFenceMeta: T,
			codeFlowValue: j,
			codeIndented: p(ee),
			codeText: p(I),
			codeTextData: j,
			data: j,
			definition: p(),
			definitionDestinationString: re,
			definitionLabelString: te,
			definitionTitleString: ne,
			emphasis: p(),
			hardBreakEscape: p(N),
			hardBreakTrailing: p(N),
			htmlFlow: p(P),
			htmlFlowData: j,
			htmlText: p(F),
			htmlTextData: j,
			image: p(R),
			label: B,
			labelText: z,
			lineEnding: M,
			link: p(L),
			listItem: p(),
			listOrdered: p(),
			listUnordered: p(),
			paragraph: p(),
			referenceString: W,
			resourceDestinationString: V,
			resourceTitleString: H,
			resource: U,
			setextHeading: p(k),
			setextHeadingLineSequence: O,
			setextHeadingText: ae,
			strong: p(),
			thematicBreak: p()
		}
	};
	y(n, (e || {}).mdastExtensions || []);
	let r = {};
	return s;
	function s(e) {
		let t = {
			type: "root",
			children: [],
			position: void 0
		}, i = {
			stack: [t],
			tokenStack: [],
			config: n,
			enter: f,
			exit: g,
			buffer: d,
			resume: _,
			data: r
		}, a = [], o = [], s = -1;
		for (; ++s < e.length;) o.push(e[s]), (e[s][1].type === "listOrdered" || e[s][1].type === "listUnordered") && (e[s][0] === "enter" ? a.push(o.length - 1) : l(o, a.pop()));
		for (e = o, s = -1; ++s < e.length;) {
			let t = n[e[s][0]];
			e[s][0] === "enter" && n.beforeEnter.length > 0 && c(n.beforeEnter, {
				...i,
				sliceSerialize: e[s][2].sliceSerialize
			}, e[s][1]), S.call(t, e[s][1].type) && t[e[s][1].type].call({
				...i,
				sliceSerialize: e[s][2].sliceSerialize
			}, e[s][1]), e[s][0] === "exit" && n.afterExit.length > 0 && c(n.afterExit, {
				...i,
				sliceSerialize: e[s][2].sliceSerialize
			}, e[s][1]);
		}
		if (i.tokenStack.length > 0) {
			let e = i.tokenStack[i.tokenStack.length - 1];
			(e[1] || x).call(i, void 0, e[0]);
		}
		for (t.position = {
			start: v(e.length > 0 ? e[0][1].start : {
				line: 1,
				column: 1,
				offset: 0
			}),
			end: v(e.length > 0 ? e[e.length - 2][1].end : {
				line: 1,
				column: 1,
				offset: 0
			})
		}, s = -1; ++s < n.transforms.length;) t = n.transforms[s](t) || t;
		return t;
	}
	function c(e, t, n) {
		let r = -1;
		for (; ++r < e.length;) e[r].call(t, n);
	}
	function l(e, t) {
		let n = e.length - 1, r = t - 1, i = -1, a = !1, o, s, c, l, u = [];
		for (; ++r <= n;) {
			let t = e[r];
			switch (t[1].type) {
				case "listUnordered":
				case "listOrdered":
				case "blockQuote":
					t[0] === "enter" ? i++ : i--, l = void 0;
					break;
				case "lineEndingBlank":
					t[0] === "enter" && (o && !l && !i && !c && (c = r), l = void 0);
					break;
				case "linePrefix":
				case "listItemValue":
				case "listItemMarker":
				case "listItemPrefix":
				case "listItemPrefixWhitespace": break;
				default: l = void 0;
			}
			if (!i && t[0] === "enter" && t[1].type === "listItemPrefix" || i === -1 && t[0] === "exit" && (t[1].type === "listUnordered" || t[1].type === "listOrdered")) {
				if (o) {
					let n = r;
					for (s = void 0; n--;) {
						let t = e[n];
						if (t[1].type === "lineEnding" || t[1].type === "lineEndingBlank") {
							if (t[0] === "exit") continue;
							s && (e[s][1].type = "lineEndingBlank", a = !0), t[1].type = "lineEnding", s = n;
						} else if (t[1].type !== "linePrefix" && t[1].type !== "blockQuotePrefix" && t[1].type !== "blockQuotePrefixWhitespace" && t[1].type !== "blockQuoteMarker" && t[1].type !== "listItemIndent") break;
					}
					c && (!s || c < s) && (o._spread = !0), o.end = Object.assign({}, s ? e[s][1].start : t[1].end), u.push({
						at: s || r,
						event: [
							"exit",
							o,
							t[2]
						]
					});
				}
				if (t[1].type === "listItemPrefix") {
					let e = {
						type: "listItem",
						_spread: !1,
						start: Object.assign({}, t[1].start),
						end: void 0
					};
					o = e, u.push({
						at: r,
						event: [
							"enter",
							e,
							t[2]
						]
					}), c = void 0, l = !0;
				}
			}
		}
		let d = e.splice(t), f = 0;
		for (r = -1; ++r < d.length;) {
			for (; f < u.length && u[f].at === t + r;) e.push(u[f++].event);
			e.push(d[r]);
		}
		e[t][1]._spread = a;
	}
	function u(e, t) {
		return n;
		function n(n) {
			f.call(this, e(n), n), t && t.call(this, n);
		}
	}
	function d() {
		this.stack.push({
			type: "fragment",
			children: []
		});
	}
	function f(e, t, n) {
		this.stack[this.stack.length - 1].children.push(e), this.stack.push(e), this.tokenStack.push([t, n || void 0]), e.position = {
			start: v(t.start),
			end: void 0
		};
	}
	function p(e) {
		return t;
		function t(t) {
			e && e.call(this, t), g.call(this, t);
		}
	}
	function g(e, t) {
		let n = this.stack.pop(), r = this.tokenStack.pop();
		if (!r) throw Error("Cannot close `" + e.type + "` (" + h({
			start: e.start,
			end: e.end
		}) + "): it’s not open");
		r[0].type !== e.type && (t ? t.call(this, e, r[0]) : (r[1] || x).call(this, e, r[0])), n.position.end = v(e.end);
	}
	function _() {
		return t(this.stack.pop());
	}
	function b() {
		this.data.expectingFirstListItemValue = !0;
	}
	function C(e) {
		if (this.data.expectingFirstListItemValue) {
			let t = this.stack[this.stack.length - 2];
			t.start = Number.parseInt(this.sliceSerialize(e), 10), this.data.expectingFirstListItemValue = void 0;
		}
	}
	function w() {
		let e = this.resume(), t = this.stack[this.stack.length - 1];
		t.lang = e;
	}
	function T() {
		let e = this.resume(), t = this.stack[this.stack.length - 1];
		t.meta = e;
	}
	function E() {
		this.data.flowCodeInside || (this.buffer(), this.data.flowCodeInside = !0);
	}
	function D() {
		let e = this.resume(), t = this.stack[this.stack.length - 1];
		t.value = e.replace(/^(\r?\n|\r)|(\r?\n|\r)$/g, ""), this.data.flowCodeInside = void 0;
	}
	function ee() {
		let e = this.resume(), t = this.stack[this.stack.length - 1];
		t.value = e.replace(/(\r?\n|\r)$/g, "");
	}
	function te(e) {
		let t = this.resume(), n = this.stack[this.stack.length - 1];
		n.label = t, n.identifier = o(this.sliceSerialize(e)).toLowerCase();
	}
	function ne() {
		let e = this.resume(), t = this.stack[this.stack.length - 1];
		t.title = e;
	}
	function re() {
		let e = this.resume(), t = this.stack[this.stack.length - 1];
		t.url = e;
	}
	function ie(e) {
		let t = this.stack[this.stack.length - 1];
		t.depth ||= this.sliceSerialize(e).length;
	}
	function ae() {
		this.data.setextHeadingSlurpLineEnding = !0;
	}
	function O(e) {
		let t = this.stack[this.stack.length - 1];
		t.depth = this.sliceSerialize(e).codePointAt(0) === 61 ? 1 : 2;
	}
	function k() {
		this.data.setextHeadingSlurpLineEnding = void 0;
	}
	function A(e) {
		let t = this.stack[this.stack.length - 1].children, n = t[t.length - 1];
		n && n.type === "text" || (n = _e(), n.position = {
			start: v(e.start),
			end: void 0
		}, t.push(n)), this.stack.push(n);
	}
	function j(e) {
		let t = this.stack.pop();
		t.value += this.sliceSerialize(e), t.position.end = v(e.end);
	}
	function M(e) {
		let t = this.stack[this.stack.length - 1];
		if (this.data.atHardBreak) {
			let n = t.children[t.children.length - 1];
			n.position.end = v(e.end), this.data.atHardBreak = void 0;
		} else !this.data.setextHeadingSlurpLineEnding && n.canContainEols.includes(t.type) && (A.call(this, e), j.call(this, e));
	}
	function N() {
		this.data.atHardBreak = !0;
	}
	function P() {
		let e = this.resume(), t = this.stack[this.stack.length - 1];
		t.value = e;
	}
	function F() {
		let e = this.resume(), t = this.stack[this.stack.length - 1];
		t.value = e;
	}
	function I() {
		let e = this.resume(), t = this.stack[this.stack.length - 1];
		t.value = e;
	}
	function L() {
		let e = this.stack[this.stack.length - 1];
		if (this.data.inReference) {
			let t = this.data.referenceType || "shortcut";
			e.type += "Reference", e.referenceType = t, delete e.url, delete e.title;
		} else delete e.identifier, delete e.label;
		this.data.referenceType = void 0;
	}
	function R() {
		let e = this.stack[this.stack.length - 1];
		if (this.data.inReference) {
			let t = this.data.referenceType || "shortcut";
			e.type += "Reference", e.referenceType = t, delete e.url, delete e.title;
		} else delete e.identifier, delete e.label;
		this.data.referenceType = void 0;
	}
	function z(e) {
		let t = this.sliceSerialize(e), n = this.stack[this.stack.length - 2];
		n.label = m(t), n.identifier = o(t).toLowerCase();
	}
	function B() {
		let e = this.stack[this.stack.length - 1], t = this.resume(), n = this.stack[this.stack.length - 1];
		this.data.inReference = !0, n.type === "link" ? n.children = e.children : n.alt = t;
	}
	function V() {
		let e = this.resume(), t = this.stack[this.stack.length - 1];
		t.url = e;
	}
	function H() {
		let e = this.resume(), t = this.stack[this.stack.length - 1];
		t.title = e;
	}
	function U() {
		this.data.inReference = void 0;
	}
	function oe() {
		this.data.referenceType = "collapsed";
	}
	function W(e) {
		let t = this.resume(), n = this.stack[this.stack.length - 1];
		n.label = t, n.identifier = o(this.sliceSerialize(e)).toLowerCase(), this.data.referenceType = "full";
	}
	function G(e) {
		this.data.characterReferenceType = e.type;
	}
	function K(e) {
		let t = this.sliceSerialize(e), n = this.data.characterReferenceType, r;
		n ? (r = a(t, n === "characterReferenceMarkerNumeric" ? 10 : 16), this.data.characterReferenceType = void 0) : r = i(t);
		let o = this.stack[this.stack.length - 1];
		o.value += r;
	}
	function q(e) {
		let t = this.stack.pop();
		t.position.end = v(e.end);
	}
	function se(e) {
		j.call(this, e);
		let t = this.stack[this.stack.length - 1];
		t.url = this.sliceSerialize(e);
	}
	function ce(e) {
		j.call(this, e);
		let t = this.stack[this.stack.length - 1];
		t.url = "mailto:" + this.sliceSerialize(e);
	}
	function le() {
		return {
			type: "blockquote",
			children: [],
			position: void 0
		};
	}
	function J() {
		return {
			type: "code",
			lang: null,
			meta: null,
			value: "",
			position: void 0
		};
	}
	function ue() {
		return {
			type: "inlineCode",
			value: "",
			position: void 0
		};
	}
	function de() {
		return {
			type: "definition",
			identifier: "",
			label: null,
			title: null,
			url: "",
			position: void 0
		};
	}
	function fe() {
		return {
			type: "emphasis",
			children: [],
			position: void 0
		};
	}
	function Y() {
		return {
			type: "heading",
			depth: 0,
			children: [],
			position: void 0
		};
	}
	function X() {
		return {
			type: "break",
			position: void 0
		};
	}
	function Z() {
		return {
			type: "html",
			value: "",
			position: void 0
		};
	}
	function pe() {
		return {
			type: "image",
			title: null,
			url: "",
			alt: null,
			position: void 0
		};
	}
	function Q() {
		return {
			type: "link",
			title: null,
			url: "",
			children: [],
			position: void 0
		};
	}
	function $(e) {
		return {
			type: "list",
			ordered: e.type === "listOrdered",
			start: null,
			spread: e._spread,
			children: [],
			position: void 0
		};
	}
	function me(e) {
		return {
			type: "listItem",
			spread: e._spread,
			checked: null,
			children: [],
			position: void 0
		};
	}
	function he() {
		return {
			type: "paragraph",
			children: [],
			position: void 0
		};
	}
	function ge() {
		return {
			type: "strong",
			children: [],
			position: void 0
		};
	}
	function _e() {
		return {
			type: "text",
			value: "",
			position: void 0
		};
	}
	function ve() {
		return {
			type: "thematicBreak",
			position: void 0
		};
	}
}
function v(e) {
	return {
		line: e.line,
		column: e.column,
		offset: e.offset
	};
}
function y(e, t) {
	let n = -1;
	for (; ++n < t.length;) {
		let r = t[n];
		Array.isArray(r) ? y(e, r) : b(e, r);
	}
}
function b(e, t) {
	let n;
	for (n in t) if (S.call(t, n)) switch (n) {
		case "canContainEols":
		case "transforms": {
			let r = t[n];
			r && e[n].push(...r);
			break;
		}
		case "afterExit":
		case "beforeEnter": {
			let r = t[n];
			r && e[n].push(r);
			break;
		}
		case "enter":
		case "exit": {
			let r = t[n];
			r && Object.assign(e[n], r);
			break;
		}
	}
}
function x(e, t) {
	throw Error(e ? "Cannot close `" + e.type + "` (" + h({
		start: e.start,
		end: e.end
	}) + "): a different token (`" + t.type + "`, " + h({
		start: t.start,
		end: t.end
	}) + ") is open" : "Cannot close document, a token (`" + t.type + "`, " + h({
		start: t.start,
		end: t.end
	}) + ") is still open");
}
var S;
function C() {
	return (C = e((() => {
		n(), s(), d(), f(), p(), r(), S = {}.hasOwnProperty;
	})))();
}
export { C as n, g as t };
